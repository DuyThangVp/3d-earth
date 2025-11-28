/**
 * Create Three.js core components
 * Scene, Camera, Renderer, Controls
 */

import * as THREE from 'three';
import {
  OrbitControls
} from "three/examples/jsm/controls/OrbitControls";

export class Basic {
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer
  public controls: OrbitControls;
  public dom: HTMLElement;

  constructor(dom: HTMLElement) {
    this.dom = dom
    this.initScenes()
    this.setControls()
  }

  /**
   * Initialize scene
   */
  initScenes() {
    this.scene = new THREE.Scene();

    // Calculate viewport for 2/3 of screen (Earth takes 2/3, login form takes 1/3)
    const viewportWidth = window.innerWidth * 2 / 3;
    const viewportHeight = window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(
      45,
      viewportWidth / viewportHeight,
      1,
      100000
    );
    // Adjust camera position to center Earth on left side
    this.camera.position.set(-50, 30, -200)


    this.renderer = new THREE.WebGLRenderer({
      alpha: true, // Transparent background
      antialias: true, // Anti-aliasing
    });
    this.renderer.setPixelRatio(window.devicePixelRatio); // Set screen pixel ratio
    this.renderer.setSize(viewportWidth, viewportHeight); // Set renderer size to 2/3 of screen
    this.renderer.setViewport(0, 0, viewportWidth, viewportHeight); // Set viewport to 2/3 of screen
    this.dom.appendChild(this.renderer.domElement); // Append to DOM
  }

  /**
   * Setup controls
   */
  setControls() {
    // Mouse controls for camera and renderer DOM
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    
    // Enable user interactions for Earth background
    this.controls.enableZoom = true;
    this.controls.enableRotate = true;
    this.controls.enablePan = false; // Keep pan disabled to prevent Earth from moving off screen
    
    // Enable damping for smooth animation with inertia
    this.controls.enableDamping = true;
    // Damping factor controls mouse drag rotation sensitivity
    this.controls.dampingFactor = 0.05;
    // Set minimum camera distance from origin
    this.controls.minDistance = 100;
    // Set maximum camera distance from origin
    this.controls.maxDistance = 300;
  }
}