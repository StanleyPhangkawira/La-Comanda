import { ServerWorkerState } from '../../../types/game';
import { SERVER_SPEED_PX_PER_SEC } from '../../floorSimHelpers';

/**
 * Advances the server orthogonally along active waypoints and updates
 * facing/direction smoothly without overshooting corners.
 */
export function stepServerAlongWaypoints(server: ServerWorkerState, serverDt: number): boolean {
  let remainingStep = SERVER_SPEED_PX_PER_SEC * serverDt;
  while (remainingStep > 0 && server.waypoints.length > 0) {
    const wp = server.waypoints[0];
    const dx = wp.x - server.x;
    const dy = wp.y - server.y;
    const segDist = Math.abs(dx) + Math.abs(dy);

    if (Math.abs(dx) >= Math.abs(dy)) {
      if (Math.abs(dx) > 0.5) {
        const dir = dx < 0 ? 'left' : 'right';
        server.facing = dir;
        server.direction = dir;
      }
    } else if (Math.abs(dy) > 0.5) {
      server.direction = dy < 0 ? 'up' : 'down';
    }

    if (segDist <= remainingStep) {
      server.x = wp.x;
      server.y = wp.y;
      server.waypoints.shift();
      remainingStep -= segDist;
    } else {
      if (Math.abs(dx) >= Math.abs(dy)) {
        server.x += Math.sign(dx) * remainingStep;
      } else {
        server.y += Math.sign(dy) * remainingStep;
      }
      remainingStep = 0;
    }
  }
  return server.waypoints.length === 0;
}
