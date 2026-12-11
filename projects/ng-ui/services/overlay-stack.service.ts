import { DOCUMENT } from '@angular/common';
import { inject, Service } from '@angular/core';

const BASE_Z_INDEX = 1000;
const Z_INDEX_STEP = 2;

@Service()
export class OverlayStackService {
  private readonly _doc = inject(DOCUMENT);
  private nextZIndex = BASE_Z_INDEX;
  private lockCount = 0;

  open(): number {
    const zIndex = this.nextZIndex;
    this.nextZIndex += Z_INDEX_STEP;
    return zIndex;
  }

  lockScroll(): void {
    if (this.lockCount === 0) this._doc.body.style.overflow = 'hidden';
    this.lockCount++;
  }

  unlockScroll(): void {
    this.lockCount = Math.max(0, this.lockCount - 1);
    if (this.lockCount === 0) this._doc.body.style.overflow = '';
  }
}
