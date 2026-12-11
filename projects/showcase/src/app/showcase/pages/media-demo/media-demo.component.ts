import { Component, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '../../../i18n/translate';
import {
  CarouselComponent,
  EditorComponent,
  GalleriaComponent,
  ImageCompareComponent,
  TerminalCommandEvent,
  TerminalComponent,
} from '@flusys/ng-ui';
import { DemoCardComponent } from '../../components/demo-card/demo-card.component';

@Component({
  selector: 'lib-media-demo',
  imports: [
    CarouselComponent,
    EditorComponent,
    GalleriaComponent,
    ImageCompareComponent,
    TerminalComponent,
    FormsModule,
    DemoCardComponent,
    TranslatePipe,
  ],
  template: `
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-(--f-text-color)">{{ 'showcase.media.title' | translate }}</h1>
      <p class="text-sm text-(--f-text-muted-color) mt-1">{{ 'showcase.media.subtitle' | translate }}</p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <lib-demo-card [title]="'showcase.media.galleria.title' | translate">
        <f-galleria [value]="galleryImages" height="14rem" class="w-full" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.media.carousel.title' | translate">
        <f-carousel [value]="galleryImages" [numVisible]="1" class="w-full">
          <ng-template let-item>
            <img [src]="item.itemImageSrc" [alt]="item.alt" class="w-full h-40 object-cover rounded-lg" />
          </ng-template>
        </f-carousel>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.media.imagecompare.title' | translate">
        <f-imagecompare
          [imageBeforeSrc]="galleryImages[0].itemImageSrc"
          [imageAfterSrc]="galleryImages[1].itemImageSrc"
          height="14rem"
          class="w-full"
        />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.media.editor.title' | translate">
        <f-editor [(ngModel)]="editorContent" class="w-full" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.media.terminal.title' | translate">
        <f-terminal #terminal welcomeMessage="ng-ui demo terminal. Try 'help'." (onCommand)="onTerminalCommand($event)" />
      </lib-demo-card>
    </div>
  `,
})
export class MediaDemoComponent {
  readonly editorContent = signal('<p>Start writing…</p>');

  readonly galleryImages = [
    { itemImageSrc: 'https://picsum.photos/id/1015/800/450', thumbnailImageSrc: 'https://picsum.photos/id/1015/100/60', alt: 'Mountain river' },
    { itemImageSrc: 'https://picsum.photos/id/1025/800/450', thumbnailImageSrc: 'https://picsum.photos/id/1025/100/60', alt: 'Dog' },
    { itemImageSrc: 'https://picsum.photos/id/1035/800/450', thumbnailImageSrc: 'https://picsum.photos/id/1035/100/60', alt: 'Forest' },
  ];

  private readonly terminalRef = viewChild(TerminalComponent);

  onTerminalCommand(event: TerminalCommandEvent): void {
    const terminal = this.terminalRef();
    if (!terminal) return;

    const [cmd, ...args] = event.command.trim().split(/\s+/);
    switch (cmd.toLowerCase()) {
      case 'help':
        terminal.respond("Commands: help, echo <text>, date, clear");
        break;
      case 'echo':
        terminal.respond(args.join(' ') || ' ');
        break;
      case 'date':
        terminal.respond(new Date().toString());
        break;
      case 'clear':
        terminal.clear();
        break;
      default:
        terminal.respond(`Unknown command: ${cmd}. Type 'help' for a list.`);
    }
  }
}
