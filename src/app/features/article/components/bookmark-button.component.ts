import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NgClass } from '@angular/common';
import { Article } from '../models/article.model';
import { BookmarkedArticle, BookmarkService } from '../services/bookmarks.service';

@Component({
  selector: 'app-bookmark-button',
  template: `
    <button
      type="button"
      class="btn btn-sm"
      [ngClass]="{
        'btn-primary': isBookmarked(),
        'btn-outline-secondary': !isBookmarked(),
      }"
      [attr.aria-pressed]="isBookmarked()"
      [attr.aria-label]="isBookmarked() ? 'Remove bookmark' : 'Bookmark article'"
      data-testid="bookmark-button"
      (click)="onToggle($event)"
    >
      <i class="ion-bookmark"></i>
      {{ isBookmarked() ? 'Saved' : 'Bookmark' }}
    </button>
  `,
  imports: [NgClass],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookmarkButtonComponent {
  private readonly bookmarkService = inject(BookmarkService);

  article = input.required<Article | BookmarkedArticle>();

  isBookmarked = computed(() => this.bookmarkService.isBookmarked(this.article().slug));

  onToggle(event: Event): void {
    event.stopPropagation();
    this.bookmarkService.toggle(this.article());
  }
}
