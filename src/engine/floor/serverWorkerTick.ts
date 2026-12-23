import { FloorTickContext } from './tickContext';
import { stepServerAlongWaypoints } from './server/serverMovement';
import {
  applyServerArrivalFacing,
  prepareAndValidateServerTask,
} from './server/serverTaskDispatch';
import {
  handleDirectTableTaskArrival,
  handleTableWalkArrival,
  stepServerWaitCompletion,
} from './server/serverTableActions';
import {
  handleDirectStationTaskArrival,
  handleStationWalkArrival,
} from './server/serverStationActions';

export function tickServerWorker(ctx: FloorTickContext): void {
  prepareAndValidateServerTask(ctx);
  const { server } = ctx;
  if (!server.activeTask) return;

  const task = server.activeTask;
  if (server.taskWaitSec > 0) {
    stepServerWaitCompletion(ctx, task);
    if (server.taskWaitSec <= 0) ctx.discreteDirty = true;
    return;
  }

  const arrived = stepServerAlongWaypoints(server, ctx.serverDt);
  if (!arrived) return;

  ctx.discreteDirty = true;
  applyServerArrivalFacing(ctx, task);

  if (task.type === 'MOVE_TO') {
    server.activeTask = null;
    return;
  }
  if (task.type === 'WALK_STATION') {
    if (task.stationKind === 'TABLE' && task.slotIndex !== undefined) {
      handleTableWalkArrival(ctx, task.slotIndex);
    } else {
      handleStationWalkArrival(ctx, task.stationKind, task.passSlotIndex);
    }
    return;
  }
  if (handleDirectTableTaskArrival(ctx, task)) return;
  handleDirectStationTaskArrival(ctx, task);
}
