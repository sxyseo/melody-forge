import { NextRequest, NextResponse } from 'next/server';
import { findAITaskById } from '@/shared/models/ai_task';
import { respData, respErr } from '@/shared/lib/resp';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await params;

    if (!taskId) {
      return NextResponse.json(
        { error: 'Task ID is required' },
        { status: 400 }
      );
    }

    // 查询任务
    const task = await findAITaskById(taskId);
    
    if (!task) {
      return NextResponse.json(
        { error: 'Task not found' },
        { status: 404 }
      );
    }

    let result = null;
    if (task.result) {
      try {
        result = JSON.parse(task.result);
      } catch {
        result = task.result;
      }
    }

    return respData({
      taskId: task.id,
      status: task.status,
      progress: calculateProgress(task.status),
      result: result,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt
    });
  } catch (error) {
    console.error('Task status query error:', error);
    return respErr(error instanceof Error ? error.message : 'Failed to query task');
  }
}

function calculateProgress(status: string): number {
  switch (status) {
    case 'pending': return 10;
    case 'processing': return 50;
    case 'completed': return 100;
    case 'failed': return 0;
    default: return 0;
  }
}
