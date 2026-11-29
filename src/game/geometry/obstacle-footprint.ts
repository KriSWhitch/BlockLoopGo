export const OBSTACLE_KNOCKOUT_RADIUS = 0.012;
export const OBSTACLE_DETAIL_WIDTH = 0.012;
// Fitted-radius units; allow additional space for rasterization, not a minimum stroke width.
const OBSTACLE_RASTER_PADDING = 0.012;
export const OBSTACLE_VISUAL_PADDING = Math.max(OBSTACLE_KNOCKOUT_RADIUS, OBSTACLE_DETAIL_WIDTH / 2)
  + OBSTACLE_RASTER_PADDING;
