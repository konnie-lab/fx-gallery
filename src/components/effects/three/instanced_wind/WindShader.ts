export const windHeader = /* glsl */ `
uniform float iwTime;
uniform float iwStrength;
uniform float iwGust;
uniform float iwWaveSize;
uniform float iwTravelSpeed;
uniform vec2 iwDirection;
uniform float iwResponse;
uniform float iwSwaySpeed;
uniform float iwStiffness;
uniform float iwBase;
uniform float iwHeight;

vec3 iwOffset(out float heightWeight, out float heightSlope) {
  mat4 worldInstance = modelMatrix * instanceMatrix;
  mat3 basis = mat3(worldInstance);
  vec2 origin = worldInstance[3].xz;
  float phase = dot(origin, vec2(1.13, 1.71));
  float front = dot(origin, iwDirection) / iwWaveSize - iwTime * iwTravelSpeed;
  float gust = pow(0.5 + 0.5 * sin(front * 6.2831853), 3.0);
  float sway = sin(iwTime * iwSwaySpeed + phase) * 0.22
    + sin(iwTime * iwSwaySpeed * 1.83 + phase * 1.37) * 0.09;
  float amount = iwHeight * length(basis[1]) * iwStrength * iwResponse
    * (0.28 + sway + iwGust * gust);
  vec3 worldOffset = vec3(iwDirection.x, 0.0, iwDirection.y) * amount;
  float determinant = dot(basis[0], cross(basis[1], basis[2]));
  vec3 localOffset = vec3(0.0);
  if (abs(determinant) > 0.000001) {
    localOffset = vec3(dot(cross(basis[1], basis[2]), worldOffset),
      dot(cross(basis[2], basis[0]), worldOffset),
      dot(cross(basis[0], basis[1]), worldOffset)) / determinant;
  }
  float h = (position.y - iwBase) / iwHeight;
  heightWeight = pow(clamp(h, 0.0, 1.0), iwStiffness);
  heightSlope = h > 0.0 && h <= 1.0 ? iwStiffness * pow(h, iwStiffness - 1.0) / iwHeight : 0.0;
  return localOffset;
}
`;

export const windPosition = /* glsl */ `
#include <begin_vertex>
float iwWeight;
float iwSlope;
vec3 iwDisplacement = iwOffset(iwWeight, iwSlope);
transformed += iwDisplacement * iwWeight;
`;

export const windNormal = /* glsl */ `
#include <beginnormal_vertex>
float iwNormalWeight;
float iwNormalSlope;
vec3 iwDerivative = iwOffset(iwNormalWeight, iwNormalSlope) * iwNormalSlope;
float iwJacobian = 1.0 + iwDerivative.y;
if (abs(iwJacobian) > 0.000001) {
  objectNormal.y -= dot(iwDerivative, objectNormal) / iwJacobian;
}
#ifdef USE_TANGENT
  objectTangent += iwDerivative * objectTangent.y;
#endif
`;
