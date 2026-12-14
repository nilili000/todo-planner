import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectDB from '@/lib/mongodb';
import WeeklyPlan from '@/models/WeeklyPlan';
import Todo from '@/models/Todo';
import { mondayOf, remapGoalIndices } from '@/lib/utils';
import { requireUser, isUnauthorized } from '@/lib/auth';

function isValidId(id: string) {
  return mongoose.Types.ObjectId.isValid(id);
}

async function relinkTodos(
  planId: string,
  userId: string,
  beforeCount: number,
  after: { from?: number | null }[]
) {
  // from 없이 목록만 보낸 요청은 위치가 그대로라고 본다.
  if (after.length && !after.some((g) => 'from' in g)) return;
  const map = remapGoalIndices(beforeCount, after.map((g) => g.from));
  const linked = await Todo.find({ userId, weeklyPlanId: planId, weeklyGoalIndex: { $ne: null } });
  await Promise.all(
    linked.map((todo) => {
      todo.weeklyGoalIndex = map[todo.weeklyGoalIndex as number] ?? undefined;
      return todo.save();
    })
  );
}

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (isUnauthorized(user)) return user;
  const { id } = await params;
  if (!isValidId(id)) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
  try {
    await connectDB();
    const plan = await WeeklyPlan.findOne({ _id: id, userId: user._id });
    if (!plan) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json(plan);
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (isUnauthorized(user)) return user;
  const { id } = await params;
  if (!isValidId(id)) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
  try {
    await connectDB();
    const body = await req.json();
    delete body.userId;
    if (body.weekStart) body.weekStart = mondayOf(String(body.weekStart));
    const before = await WeeklyPlan.findOne({ _id: id, userId: user._id }).lean<{ goals: { text: string }[] }>();
    if (!before) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    const plan = await WeeklyPlan.findOneAndUpdate(
      { _id: id, userId: user._id },
      body,
      { new: true, runValidators: true }
    );
    if (!plan) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (body.goals) await relinkTodos(id, user._id, before.goals.length, body.goals);
    return NextResponse.json(plan);
  } catch (err: unknown) {
    if ((err as { name?: string }).name === 'ValidationError') {
      return NextResponse.json({ error: '입력값이 올바르지 않습니다.' }, { status: 400 });
    }
    if ((err as { code?: number }).code === 11000) {
      return NextResponse.json({ error: 'Weekly plan already exists for this week' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (isUnauthorized(user)) return user;
  const { id } = await params;
  if (!isValidId(id)) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
  try {
    await connectDB();
    const plan = await WeeklyPlan.findOneAndDelete({ _id: id, userId: user._id });
    if (!plan) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    await Todo.updateMany({ userId: user._id, weeklyPlanId: id }, { $unset: { weeklyPlanId: 1, weeklyGoalIndex: 1 } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (isUnauthorized(user)) return user;
  const { id } = await params;
  if (!isValidId(id)) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
  try {
    await connectDB();
    const { goalIndex } = await req.json();
    const plan = await WeeklyPlan.findOne({ _id: id, userId: user._id });
    if (!plan) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (!Number.isInteger(goalIndex) || goalIndex < 0 || goalIndex >= plan.goals.length) {
      return NextResponse.json({ error: 'Invalid goal index' }, { status: 400 });
    }
    plan.goals[goalIndex].done = !plan.goals[goalIndex].done;
    await plan.save();
    return NextResponse.json(plan);
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
