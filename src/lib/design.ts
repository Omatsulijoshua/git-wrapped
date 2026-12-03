export type PublicDesign='classic'|'rewind';
export const publicDesign:PublicDesign=typeof document!=='undefined'&&document.documentElement.dataset.ui==='rewind'?'rewind':'classic';
export const isRewind=publicDesign==='rewind';
export const isDesignPreview=typeof document!=='undefined'&&document.documentElement.dataset.uiPreview==='true';
