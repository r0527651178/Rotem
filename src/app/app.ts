import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { DOCUMENT, ViewportScroller } from '@angular/common';
import { filter, map } from 'rxjs';
import { ContentService } from './content';
import { Header } from './header/header';
import { BackToTop } from './back-to-top/back-to-top';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, BackToTop],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly content = inject(ContentService).content;

  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  /** The About page has no black header bar (sketch 7). */
  protected readonly transparentHeader = computed(() => this.url().startsWith('/about'));

  private readonly doc = inject(DOCUMENT);

  constructor() {
    // Each route is its own canonical URL (the static index.html tag points at "/" only).
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => this.updateCanonical(e.urlAfterRedirects));
    // Keep anchor targets clear of the fixed header.
    inject(ViewportScroller).setOffset(() => [0, 90]);
  }

  private updateCanonical(url: string): void {
    let path = url.split(/[?#]/)[0];
    // Hero review options are variants of the home page.
    if (path.startsWith('/hero/')) path = '/';
    if (path.length > 1) path = path.replace(/\/+$/, '');
    const href = 'https://t-rotem.com' + path;
    const head = this.doc.head;
    let link = head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.doc.createElement('link');
      link.rel = 'canonical';
      head.appendChild(link);
    }
    link.href = href;
    head.querySelector('meta[property="og:url"]')?.setAttribute('content', href);
  }
}
