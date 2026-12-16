// Apply thrust at the center of mass in the car's local forward direction.
export function applyBoost(chassis, strength) {
  chassis.force.x += Math.cos(chassis.angle) * strength;
  chassis.force.y += Math.sin(chassis.angle) * strength;
}
