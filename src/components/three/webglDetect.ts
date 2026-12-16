import { QualityLevel } from '../../shared/types';

export interface WebGLCapabilities {
  supported: boolean;
  isSoftwareRenderer: boolean;
  rendererName: string;
}

let cachedCaps: WebGLCapabilities | null = null;

export function detectWebGLSupport(): WebGLCapabilities {
  if (cachedCaps) return cachedCaps;
  if (typeof document === 'undefined') {
    return { supported: false, isSoftwareRenderer: false, rendererName: 'ssr' };
  }

  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) as WebGLRenderingContext | null) ||
      (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);

    if (!gl) {
      cachedCaps = { supported: false, isSoftwareRenderer: false, rendererName: 'none' };
      return cachedCaps;
    }

    let rendererName = 'webgl';
    try {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        rendererName = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || 'webgl');
      } else {
        rendererName = String(gl.getParameter(gl.RENDERER) || 'webgl');
      }
    } catch {
      rendererName = 'webgl';
    }

    const lower = rendererName.toLowerCase();
    const isSoftwareRenderer =
      lower.includes('swiftshader') ||
      lower.includes('llvmpipe') ||
      lower.includes('software') ||
      lower.includes('microsoft basic render');

    const loseExt = gl.getExtension('WEBGL_lose_context');
    loseExt?.loseContext();

    cachedCaps = {
      supported: true,
      isSoftwareRenderer,
      rendererName,
    };
    return cachedCaps;
  } catch {
    cachedCaps = { supported: false, isSoftwareRenderer: false, rendererName: 'error' };
    return cachedCaps;
  }
}

export function getRecommendedQuality(reducedMotion = false): QualityLevel {
  const caps = detectWebGLSupport();
  if (!caps.supported || caps.isSoftwareRenderer || reducedMotion) {
    return 'low';
  }
  if (typeof window !== 'undefined' && window.innerWidth < 768) {
    return 'medium';
  }
  return 'high';
}
