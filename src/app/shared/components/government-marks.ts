import { NgOptimizedImage } from '@angular/common';
import { Component } from '@angular/core';

@Component({
  selector: 'tdis-government-marks',
  imports: [NgOptimizedImage],
  template: `
    <img
      ngSrc="fiji-coat-of-arms.png"
      width="192"
      height="189"
      alt="Republic of Fiji coat of arms"
      priority
    />
    <img ngSrc="logo-MOJ-1.png" width="192" height="191" alt="Fiji Ministry of Justice" priority />
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
      align-items: center;
      gap: 0.625rem;
    }

    img {
      display: block;
      width: auto;
      height: clamp(40px, 6vw, 60px);
    }
  `,
})
export class GovernmentMarks {}
