import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import mongoose from 'mongoose';
import Goal from '@/models/Goal';
import Todo from '@/models/Todo';
import { requireUser, isUnauthorized } from '@/lib/auth';

export async function GET() {
  const user = await requireUser();
  if (isUnauthorized(user)) return user;
  try {
    await connectDB();
    const goals = await Goal.find({ userId: user._id }).sort({ createdAt: -1 });
    const stats = await Todo.aggregate<{ _id: mongoose.Types.ObjectId; total: number; done: number }>([
      { $match: { userId: new mongoose.Types.ObjectId(user._id), goalId: { $ne: null } } },
      {
        $group: {
          _id: '$goalId',
          total: { $sum: 1 },
          done: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } },
        },
      },
    ]);
    const progress = new Map(stats.map((s) => [String(s._id), Math.round((s.done / s.total) * 100)]));
    return NextResponse.json(
      goals.map((g) => ({ ...g.toObject(), progress: progress.get(String(g._id)) ?? 0 }))
    );
  } catch {
    return NextResponse.json({ error: 'Failed to fetch goals' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const user = await requireUser();
  if (isUnauthorized(user)) return user;
  try {
    await connectDB();
    const body = await req.json();
    delete body.userId;
    const goal = await Goal.create({ ...body, userId: user._id });
    return NextResponse.json(goal, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to create goal' }, { status: 400 });
  }
}
