/**
 * Redesigned sculpted toy-clay 3D chibi character rigs (regulars, 9 special archetypes,
 * and Server / Chef / Bistro Stylist workers). Legacy boxy 3D designs have been deleted.
 */
export {
  createPeople3DGeometryPool,
  directionToYaw,
  type ChibiFaceHandles,
  type People3DGeometryPool,
} from './people3d/people3dGeometryPool';

export {
  buildChibiArmPivot,
  buildChibiCustomerRig3D,
  buildChibiLegPivot,
  type PersonRig,
} from './people3d/people3dCustomerBuilder';

export {
  buildChefWorker3D,
  buildServerWorker3D,
  buildStylistWorker3D,
  type ChefWorker3DRig,
  type ServerWorker3DRig,
  type StylistWorker3DRig,
} from './people3d/people3dWorkersBuilder';
