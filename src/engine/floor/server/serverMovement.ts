import { ServerWorkerState } from '../../../types/game';
import { SERVER_SPEED_PX_PER_SEC } from '../../floorSimHelpers';

/**
 * Advances the server orthogonally along active waypoints and smoothly interpolates
 * `server.elevationY` along each segment without overshooting or vertical teleporting.
 */
export function stepServerAlongWaypoints(server: ServerWorkerState, serverDt: number): boolean {
  let remainingStep = SERVER_SPEED_PX_PER_SEC * serverDt;
  while (remainingStep > 0 && server.waypoints.length > 0) {
    const wp = server.waypoints[0];
    const dx = wp.x - server.x;
    const dy = wp.y - server.y;
    const segDist = Math.abs(dx) + Math.abs(dy);
    const curElev = server.elevationY ?? 0;
    const targetElev = wp.elevationY ?? curElev;

    if (Math.abs(dx) >= Math.abs(dy)) {
      if (Math.abs(dx) > 0.5) {
        const dir = dx < 0 ? 'left' : 'right';
        server.facing = dir;
        server.direction = dir;
      }
    } else if (Math.abs(dy) > 0.5) {
      server.direction = dy < 0 ? 'up' : 'down';
    }

    if (segDist <= 1e-4) {
      server.x = wp.x;
      server.y = wp.y;
      server.elevationY = targetElev;
      server.waypoints.shift();
      continue;
    }

    if (segDist <= remainingStep) {
      server.x = wp.x;
      server.y = wp.y;
      server.elevationY = targetElev;
      server.waypoints.shift();
      remainingStep -= segDist;
    } else {
      const fraction = remainingStep / segDist;
      if (Math.abs(dx) >= Math.abs(dy)) {
        server.x += Math.sign(dx) * remainingStep;
      } else {
        server.y += Math.sign(dy) * remainingStep;
      }
      server.elevationY = curElev + (targetElev - curElev) * fraction;
      remainingStep = 0;
    }
  }
  return server.waypoints.length === 0;
}
