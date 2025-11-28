/**
 * 创建 threejs 四大天王
 * 场景、相机、渲染器、控制器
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
   * 初始化场景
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
    this.camera.position.set(-50, 30, -250)


    this.renderer = new THREE.WebGLRenderer({
      alpha: true, // 透明
      antialias: true, // 抗锯齿
    });
    this.renderer.setPixelRatio(window.devicePixelRatio); // 设置屏幕像素比
    this.renderer.setSize(viewportWidth, viewportHeight); // 设置渲染器宽高为2/3屏
    this.renderer.setViewport(0, 0, viewportWidth, viewportHeight); // 设置视口为2/3屏
    this.dom.appendChild(this.renderer.domElement); // 添加到dom中
  }

  /**
   * 设置控制器
   */
  setControls() {
    // 鼠标控制      相机，渲染dom
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    
    // Enable user interactions for Earth background
    this.controls.enableZoom = true;
    this.controls.enableRotate = true;
    this.controls.enablePan = false; // Keep pan disabled to prevent Earth from moving off screen
    
    // 使动画循环使用时阻尼或自转 意思是否有惯性
    this.controls.enableDamping = true;
    // 动态阻尼系数 就是鼠标拖拽旋转灵敏度
    this.controls.dampingFactor = 0.05;
    // 是否可以缩放
    // 设置相机距离原点的最近距离
    this.controls.minDistance = 100;
    // 设置相机距离原点的最远距离
    this.controls.maxDistance = 300;
  }
}