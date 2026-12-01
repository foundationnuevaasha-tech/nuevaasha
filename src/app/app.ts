import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'contents',
    // Image deterrent: no right-click "Save image as…" / "Open image in new tab" and no dragging out.
    '(document:contextmenu)': 'blockImage($event)',
    '(document:dragstart)': 'blockImage($event)',
  },
  template: `<router-outlet />`,
})
export class App {
  protected blockImage(e: Event) {
    if ((e.target as Element | null)?.closest?.('img, picture')) e.preventDefault();
  }
}
