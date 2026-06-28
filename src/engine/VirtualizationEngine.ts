export const VirtualizationEngine = {
  calculateVisibleWindow(scrollTop: number, viewportHeight: number, rowHeight: number) {
    const visibleStart = Math.max(0, Math.floor(scrollTop / rowHeight));
    const visibleEnd = Math.max(0, Math.ceil((scrollTop + viewportHeight) / rowHeight));
    return { visibleStart, visibleEnd };
  },

  calculateOverscan(visibleStart: number, visibleEnd: number, totalRows: number, overscan: number) {
    const overscanStart = Math.max(0, visibleStart - overscan);
    const overscanEnd = totalRows === 0 ? -1 : Math.min(totalRows - 1, visibleEnd + overscan);
    return { overscanStart, overscanEnd };
  },

  calculatePoolSize(viewportHeight: number, rowHeight: number, overscanTop: number, overscanBottom: number) {
    const visibleRows = Math.ceil(viewportHeight / rowHeight);
    return visibleRows + overscanTop + overscanBottom + 1;
  },

  clampScrollTop(scrollTop: number, viewportHeight: number, totalHeight: number) {
    const maxScroll = Math.max(0, totalHeight - viewportHeight);
    return Math.max(0, Math.min(scrollTop, maxScroll));
  },

  calculateTranslateY(logicalIndex: number, rowHeight: number) {
    return logicalIndex * rowHeight;
  },

  mapPoolIndex(logicalIndex: number, poolSize: number) {
    if (poolSize === 0) return 0;
    return logicalIndex % poolSize;
  }
};
