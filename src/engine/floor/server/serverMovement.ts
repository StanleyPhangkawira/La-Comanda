import { ServerWorkerState } from '../../../types/game';
import { SERVER_SPEED_PX_PER_SEC } from '../../floorSimHelpers';

const STAIR_SPEED_DIVISOR = 3;

/**
 * Advances the server orthogonally along active waypoints and smoothly interpolates
 * `server.elevationY` along each segment without overshooting or vertical teleporting.
 * Server walks 3x slower while ascending or descending stairs.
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
    const isStairSegment = Math.abs(targetElev - curElev) > 1;
    const costMultiplier = isStairSegment ? STAIR_SPEED_DIVISOR : 1;
    const effectiveStep = remainingStep / costMultiplier;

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

    if (segDist <= effectiveStep) {
      server.x = wp.x;
      server.y = wp.y;
      server.elevationY = targetElev;
      server.waypoints.shift();
      remainingStep -= segDist * costMultiplier;
    } else {
      const fraction = effectiveStep / segDist;
      if (Math.abs(dx) >= Math.abs(dy)) {
        server.x += Math.sign(dx) * effectiveStep;
      } else {
        server.y += Math.sign(dy) * effectiveStep;
      }
      server.elevationY = curElev + (targetElev - curElev) * fraction;
      remainingStep = 0;
    }
  }
  return server.waypoints.length === 0;
}
