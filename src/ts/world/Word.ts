import {
  MeshBasicMaterial, PerspectiveCamera,
  Scene, ShaderMaterial, WebGLRenderer
} from "three";
import {
  OrbitControls
} from "three/examples/jsm/controls/OrbitControls";

// interfaces
import { IWord } from '../interfaces/IWord'

import { Basic } from './Basic'
import Sizes from '../Utils/Sizes'
import { Resources } from './Resources';

// earth 
import Earth from './Earth'
import Data from './Data'

export default class World {
  public basic: Basic;
  public scene: Scene;
  public camera: PerspectiveCamera;
  public renderer: WebGLRenderer
  public controls: OrbitControls;
  public sizes: Sizes;
  public material: ShaderMaterial | MeshBasicMaterial;
  public resources: Resources;
  public option: IWord;
  public earth: Earth;


  constructor(option: IWord) {
    /**
     * Load resources
     */
    this.option = option

    this.basic = new Basic(option.dom)
    this.scene = this.basic.scene
    this.renderer = this.basic.renderer
    this.controls = this.basic.controls
    this.camera = this.basic.camera

    this.sizes = new Sizes({ dom: option.dom })

    this.sizes.$on('resize', () => {
      // Calculate viewport for 2/3 of screen (Earth takes 2/3, login form takes 1/3)
      const viewportWidth = Number(this.sizes.viewport.width) * 2 / 3
      const viewportHeight = Number(this.sizes.viewport.height)
      
      this.renderer.setSize(viewportWidth, viewportHeight)
      this.renderer.setViewport(0, 0, viewportWidth, viewportHeight)
      this.camera.aspect = viewportWidth / viewportHeight
      this.camera.updateProjectionMatrix()
    })

    this.resources = new Resources(async () => {
      await this.createEarth()
      // Start rendering
      this.render()
    })
  }

  async createEarth() {

    // Resources loaded, start creating Earth (see comments in new Earth() type)
    this.earth = new Earth({
      data: Data,
      dom: this.option.dom,
      textures: this.resources.textures,
      earth: {
        radius: 50,
        rotateSpeed: 0.002,
        isRotation: true
      },
      satellite: {
        show: true,
        rotateSpeed: -0.01,
        size: 1,
        number: 2
      },
      punctuation: {
        circleColor: 0x3892ff,
        lightColumn: {
          startColor: 0xe4007f, // Start point color
          endColor: 0xffffff, // End point color
        },
      },
      flyLine: {
        color: 0xf3ae76, // Flight line color
        flyLineColor: 0xff7714, // Flying line color
        speed: 0.004, // Trailing flight line speed
      }
    })

    this.scene.add(this.earth.group)

    await this.earth.init()

    // Hide loading DOM
    const loading = document.querySelector('#loading')
    loading.classList.add('out')

  }

  /**
   * Render function
   */
  public render() {
    requestAnimationFrame(this.render.bind(this))
    this.renderer.render(this.scene, this.camera)
    this.controls && this.controls.update()
    this.earth && this.earth.render()
  }
}