import { Component, computed, inject, input } from '@angular/core';
import { ContentService } from '../content';
import { Hero } from '../hero/hero';
import { Capabilities } from '../capabilities/capabilities';
import { Stats } from '../stats/stats';
import { SiteFooter } from '../site-footer/site-footer';

@Component({
  selector: 'app-home',
  imports: [Hero, Capabilities, Stats, SiteFooter],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  protected readonly content = inject(ContentService).content;
  /** Route param of /hero/:option; empty on the regular home page. */
  readonly option = input<string>();
  private readonly heroOption = computed(() => {
    const key = this.option();
    return (key && this.content()?.heroOptions?.[key]) || null;
  });
  protected readonly heroImages = computed(() => {
    const o = this.heroOption();
    if (Array.isArray(o)) return o;
    if (o) return o.images ?? [];
    return this.content()?.hero.images ?? [];
  });
  protected readonly heroVideo = computed(() => {
    const o = this.heroOption();
    if (o) return Array.isArray(o) ? null : o.video;
    return this.content()?.hero.video ?? null;
  });
}
