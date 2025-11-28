
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-nocheck
import { ArcCurve, BufferAttribute, BufferGeometry,
Color, Line, LineBasicMaterial, Points, PointsMaterial, 
Quaternion, Vector3 } from 'three';
import { lon2xyz } from './common';

/*
 * Draw an arc flight line
 * 5 parameters: (flight line arc trajectory radius, start angle, end angle)
 */
function createFlyLine(radius, startAngle, endAngle,color) {
  const geometry = new BufferGeometry(); // Declare a geometry object BufferGeometry
  // ArcCurve creates an arc curve
  const arc = new ArcCurve(0, 0, radius, startAngle, endAngle, false);
  // getSpacedPoints is a method of base class Curve, returns an array of vector2 objects as elements
  const pointsArr = arc.getSpacedPoints(100); // Number of segments 80, returns 81 vertices
  geometry.setFromPoints(pointsArr); // setFromPoints method extracts data from pointsArr to change geometry vertex attributes
  // Each vertex corresponds to a percentage data attributes.percent to control point rendering size
  const percentArr = []; // attributes.percent data
  for (let i = 0; i < pointsArr.length; i++) {
    percentArr.push(i / pointsArr.length);
  }
  const percentAttribue = new BufferAttribute(
    new Float32Array(percentArr),
    1
  );
  // Point model changes from large to small through vertex data percent, creating tadpole-shaped flight line
  geometry.attributes.percent = percentAttribue;
  // Batch calculate all vertex color data
  const colorArr = [];
  for (let i = 0; i < pointsArr.length; i++) {
    const color1 = new Color(0xec8f43); // Trajectory line color cyan
    const color2 = new Color(0xf3ae76); // Yellow
    const color = color1.lerp(color2, i / pointsArr.length);
    colorArr.push(color.r, color.g, color.b);
  }
  // Set geometry vertex color data
  geometry.attributes.color = new BufferAttribute(
    new Float32Array(colorArr),
    3
  );
  const size = 1.3;
  // Point model renders each vertex of the geometry
  const material = new PointsMaterial({
    size, // Point size
    // vertexColors: VertexColors, // Use vertex color rendering
    transparent: true,
    depthWrite: false,
  });
  // Modify point material shader source code (Note: details may vary slightly between versions, but the overall approach is the same)
  material.onBeforeCompile = function (shader) {
    // Declare an attribute variable in vertex shader: percentage
    shader.vertexShader = shader.vertexShader.replace(
      "void main() {",
      [
        "attribute float percent;", // Vertex size percentage variable, controls point rendering size
        "void main() {",
      ].join("\n") // .join() combines array elements into string
    );
    // Adjust point rendering size calculation method
    shader.vertexShader = shader.vertexShader.replace(
      "gl_PointSize = size;",
      ["gl_PointSize = percent * size;"].join("\n") // .join() combines array elements into string
    );
  };
  const FlyLine = new Points(geometry, material);
  material.color = new Color(color)
  FlyLine.name = "FlightLine";

  return FlyLine;
}


/**Input longitude and latitude coordinates of any two points on Earth, draw a flight line arc trajectory through function flyArc
 * lon1,lat1: trajectory line start point longitude/latitude coordinates
 * lon2,lat2: trajectory line end point longitude/latitude coordinates
 */
function flyArc(radius, lon1, lat1, lon2, lat2,options) {
  const sphereCoord1 = lon2xyz(radius, lon1, lat1); // Convert longitude/latitude coordinates to spherical coordinates
  // startSphereCoord: trajectory line start point spherical coordinates
  const startSphereCoord = new Vector3(sphereCoord1.x, sphereCoord1.y, sphereCoord1.z);
  const sphereCoord2 = lon2xyz(radius, lon2, lat2);
  // endSphereCoord: trajectory line end point spherical coordinates
  const endSphereCoord = new Vector3(sphereCoord2.x, sphereCoord2.y, sphereCoord2.z);

  // Calculate start point, end point symmetric about y-axis and rotation quaternion needed to draw arc
  const startEndQua = _3Dto2D(startSphereCoord, endSphereCoord)
  // Call arcXOY function to draw an arc flight line trajectory
  const arcline = arcXOY(radius, startEndQua.startPoint, startEndQua.endPoint,options);
  arcline.quaternion.multiply(startEndQua.quaternion)
  return arcline;
}
/*
* Rotate any two flight line start and end points on 3D sphere around sphere center to XOY plane,
* while maintaining symmetry about y-axis, draw an arc using the new start and end points obtained through rotation,
* finally reverse rotate the drawn arc back to the original start and end points
*/
function _3Dto2D(startSphere, endSphere) {
  /*Calculate first rotation quaternion: represents how to rotate from one plane to another*/
  const origin = new Vector3(0, 0, 0); // Sphere center coordinates
  const startDir = startSphere.clone().sub(origin); // Direction vector from flight line start point to sphere center
  const endDir = endSphere.clone().sub(origin); // Direction vector from flight line end point to sphere center
  // dir1 and dir2 form a triangle, .cross() cross product calculates the triangle normal
  const normal = startDir.clone().cross(endDir).normalize();
  const xoyNormal = new Vector3(0, 0, 1); // XOY plane normal
  // .setFromUnitVectors() calculates quaternion needed to rotate from normal vector to xoyNormal vector
  // quaternion represents quaternion needed to rotate spherical flight line to XOY plane
  const quaternion3D_XOY = new Quaternion().setFromUnitVectors(normal, xoyNormal);
  /*First rotation: flight line start and end points rotate from 3D space to XOY plane*/
  const startSphereXOY = startSphere.clone().applyQuaternion(quaternion3D_XOY);
  const endSphereXOY = endSphere.clone().applyQuaternion(quaternion3D_XOY);

  /*Calculate second rotation quaternion*/
  // middleV3: midpoint of startSphereXOY and endSphereXOY
  const middleV3 = startSphereXOY.clone().add(endSphereXOY).multiplyScalar(0.5);
  const midDir = middleV3.clone().sub(origin).normalize(); // Vector before rotation midDir, direction vector from midpoint middleV3 to sphere center
  const yDir = new Vector3(0, 1, 0); // Vector after rotation yDir, i.e., y-axis
  // .setFromUnitVectors() calculates quaternion needed to rotate from midDir vector to yDir vector
  // quaternion2 represents quaternion needed to make start and end points symmetric about y-axis after first rotation to XOY plane
  const quaternionXOY_Y = new Quaternion().setFromUnitVectors(midDir, yDir);

  /*Second rotation: rotate points that rotated to XOY plane again to achieve symmetry about Y-axis*/
  const startSpherXOY_Y = startSphereXOY.clone().applyQuaternion(quaternionXOY_Y);
  const endSphereXOY_Y = endSphereXOY.clone().applyQuaternion(quaternionXOY_Y);

  /**A quaternion represents a rotation process
   * .invert() method represents the inverse of quaternion, simply put it reverses the rotation process
   * Execute .invert() on quaternions of two rotations to get inverse, then execute .multiply() to multiply
   * New version .invert() corresponds to old version .invert()
   */
  const quaternionInverse = quaternion3D_XOY.clone().invert().multiply(quaternionXOY_Y.clone().invert())
  return {
    // Return inverse quaternion of two rotations
    quaternion: quaternionInverse,
    // Arc start and end point coordinates symmetric about y-axis on XOY plane after two rotations
    startPoint: startSpherXOY_Y,
    endPoint: endSphereXOY_Y,
  }
}
/**Through function arcXOY() can draw an arc curve symmetric about y-axis on XOY plane
 * startPoint, endPoint: represent arc curve start and end point coordinate values, start and end points are symmetric about y-axis
 * Also draw a flight line segment based on the arc trajectory*/
function arcXOY(radius,startPoint, endPoint,options) {
  // Calculate midpoint of two points
  const middleV3 = new Vector3().addVectors(startPoint, endPoint).multiplyScalar(0.5);
  // Direction dir of chord perpendicular (vector from chord midpoint to center)
  const dir = middleV3.clone().normalize()
  // Calculate radian value of angle formed by spherical flight line start point, end point and sphere center
  const earthRadianAngle = radianAOB(startPoint, endPoint, new Vector3(0, 0, 0))
  /*Set flight line trajectory arc middle point coordinates
  Radian value * radius * 0.2: represents distance from flight line trajectory arc top to Earth sphere surface
  The farther the start and end points are, the higher the arc top is from the sphere surface*/
  const arcTopCoord = dir.multiplyScalar(radius + earthRadianAngle * radius * 0.2) // Yellow flight line height
  // Find circumcenter of three points (flight line arc trajectory center coordinates)
  const flyArcCenter = threePointCenter(startPoint, endPoint, arcTopCoord)
  // Flight line arc trajectory radius flyArcR
  const flyArcR = Math.abs(flyArcCenter.y - arcTopCoord.y);
  /*Radian value of angle between line from coordinate origin to flight line start point and y-axis negative half-axis
  Parameters are: flight line arc start point, a point on y-axis negative half-axis, flight line arc center*/
  const flyRadianAngle = radianAOB(startPoint, new Vector3(0, -1, 0), flyArcCenter);
  const startAngle = -Math.PI / 2 + flyRadianAngle; // Flight line arc start angle
  const endAngle = Math.PI - startAngle; // Flight line arc end angle
  // Call arc line model drawing function
  const arcline = circleLine(flyArcCenter.x, flyArcCenter.y, flyArcR, startAngle, endAngle, options.color)
  // const arcline = new Group(); // Don't draw trajectory line, use Group to replace circleLine()
  arcline.center = flyArcCenter; // Flight line arc custom property representing flight line arc center
  arcline.topCoord = arcTopCoord; // Flight line arc custom property representing flight line arc middle point, i.e., top coordinates

  // const flyAngle = Math.PI/ 10; // Flight line arc fixed radian
  const flyAngle = (endAngle - startAngle) / 7; // Flight line arc radian is related to trajectory line radian
  // Draw a flight line segment, center as coordinate origin
  const flyLine = createFlyLine(flyArcR, startAngle, startAngle + flyAngle, options.flyLineColor);
  flyLine.position.y = flyArcCenter.y; // Translate flight line arc to coincide with flight line trajectory arc
  // Flight line segment flyLine as child object of flight line trajectory arcLine, inherits translation, rotation and other transformations
  arcline.add(flyLine);
  // Flight line segment movement range startAngle~flyEndAngle
  flyLine.flyEndAngle = endAngle - startAngle - flyAngle;
  flyLine.startAngle = startAngle;
  // arcline.flyEndAngle: flight line segment current angle position, set a random value here for demonstration
  flyLine.AngleZ = arcline.flyEndAngle * Math.random();
  // flyLine.rotation.z = arcline.AngleZ;
  // arcline.flyLine points to flight line segment, convenient for accessing flight line segment when setting animation
  arcline.userData['flyLine'] = flyLine;

  return arcline
}
/*Calculate radian value of angle formed by two points on sphere and sphere center
Parameters point1, point2: represent coordinates Vector3 of two points on Earth sphere surface
Calculate radian value of AOB angle formed by points A, B and vertex O*/
function radianAOB(A, B, O) {
  // dir1, dir2: direction vectors from two points on sphere to sphere center
  const dir1 = A.clone().sub(O).normalize();
  const dir2 = B.clone().sub(O).normalize();
  // Dot product .dot() calculates angle cosine value
  const cosAngle = dir1.clone().dot(dir2);
  const radianAngle = Math.acos(cosAngle); // Convert cosine value to angle radian value, can calculate angle range 0~180 degrees through cosine value
  return radianAngle
}
/*Draw an arc curve model Line
5 parameters: (center x coordinate, center y coordinate, flight line arc trajectory radius, start angle, end angle)*/
function circleLine(x, y, r, startAngle, endAngle,color) {
  const geometry = new BufferGeometry(); // Declare a geometry object Geometry
  // ArcCurve creates an arc curve
  const arc = new ArcCurve(x, y, r, startAngle, endAngle, false);
  // getSpacedPoints is a method of base class Curve, returns an array of vector2 objects as elements
  const points = arc.getSpacedPoints(80); // Number of segments 50, returns 51 vertices
  geometry.setFromPoints(points); // setFromPoints method extracts data from points to change geometry vertex attributes
  const material = new LineBasicMaterial({
    color:color || 0xd18547,
  }); // Line material
  const line = new Line(geometry, material); // Line model object
  return line;
}
// Find circumcenter of three points, p1, p2, p3 represent coordinates Vector3 of three points
function threePointCenter(p1, p2, p3) {
  const L1 = p1.lengthSq(); // Square of distance from p1 to coordinate origin
  const L2 = p2.lengthSq();
  const L3 = p3.lengthSq();
  const x1 = p1.x,
    y1 = p1.y,
    x2 = p2.x,
    y2 = p2.y,
    x3 = p3.x,
    y3 = p3.y;
  const S = x1 * y2 + x2 * y3 + x3 * y1 - x1 * y3 - x2 * y1 - x3 * y2;
  const x = (L2 * y3 + L1 * y2 + L3 * y1 - L2 * y1 - L3 * y2 - L1 * y3) / S / 2;
  const y = (L3 * x2 + L2 * x1 + L1 * x3 - L1 * x2 - L2 * x3 - L3 * x1) / S / 2;
  // Three-point circumcenter coordinates
  const center = new Vector3(x, y, 0);
  return center
}


export {
  arcXOY,
  flyArc
}
