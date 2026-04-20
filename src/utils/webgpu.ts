/**
 * WebGPU Support Detection
 * 
 * Checks if the browser supports WebGPU, which is required for
 * running LLM inference locally via WebLLM.
 */

/**
 * Check if WebGPU is supported in the current browser
 * 
 * In development mode, you can bypass this check by adding ?devmode to the URL
 */
export async function checkWebGPUSupport(): Promise<boolean> {
  // Allow dev mode bypass for testing
  const urlParams = new URLSearchParams(window.location.search);
  const isDevMode = urlParams.has('devmode') || urlParams.has('dev');
  
  if (isDevMode) {
    console.warn('🔧 Dev mode: Bypassing WebGPU check');
    return true;
  }
  
  // Check if navigator.gpu exists
  if (!navigator.gpu) {
    console.warn('navigator.gpu not available');
    console.info('💡 Tip: Add ?devmode to URL to bypass WebGPU check for development');
    return false;
  }
  
  try {
    // Try to request an adapter
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) {
      console.warn('No GPU adapter found');
      return false;
    }
    
    // Try to get device info
    const info = await adapter.requestAdapterInfo();
    console.log('WebGPU Adapter:', info);
    
    return true;
  } catch (error) {
    console.error('WebGPU check failed:', error);
    console.info('💡 Tip: Add ?devmode to URL to bypass WebGPU check for development');
    return false;
  }
}

/**
 * Get WebGPU device information
 */
export async function getGPUInfo(): Promise<{
  vendor: string;
  architecture: string;
  device: string;
  description: string;
} | null> {
  try {
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) return null;
    
    const info = await adapter.requestAdapterInfo();
    return {
      vendor: info.vendor,
      architecture: info.architecture,
      device: info.device,
      description: info.description,
    };
  } catch {
    return null;
  }
}