'use client';
import { useState } from 'react';
import { WeeklyPlan } from '@/types';

interface WeeklyNotesProps {
  plan: WeeklyPlan;
  onSave: (data: { memo: string; retrospective: string }) => Promise<void>;
}

const textareaClass =
  'mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none';

export default function WeeklyNotes({ plan, onSave }: WeeklyNotesProps) {
  const [memo, setMemo] = useState(plan.memo ?? '');
  const [retrospective, setRetrospective] = useState(plan.retrospective ?? '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({ memo, retrospective });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
      <h3 className="font-semibold text-gray-800">메모 & 회고</h3>
      <label className="block text-sm font-medium text-gray-700">
        메모
        <textarea value={memo} onChange={(e) => setMemo(e.target.value)} rows={3} className={textareaClass} />
      </label>
      <label className="block text-sm font-medium text-gray-700">
        주간 회고
        <textarea
          value={retrospective}
          onChange={(e) => setRetrospective(e.target.value)}
          rows={4}
          placeholder="이번 주를 돌아보며..."
          className={textareaClass}
        />
      </label>
      <button
        onClick={handleSave}
        disabled={saving}
        className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 disabled:opacity-50"
      >
        {saving ? '저장 중...' : '저장'}
      </button>
    </div>
  );
}
