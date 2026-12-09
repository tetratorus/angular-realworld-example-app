import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { BookmarkService } from '../services/bookmarks.service';
import { BookmarkButtonComponent } from './bookmark-button.component';
import { DefaultImagePipe } from '../../../shared/pipes/default-image.pipe';

@Component({
  selector: 'app-reading-list',
  template: `
    <div class="reading-list">
      <div class="reading-list-toolbar">
        <input
          type="search"
          class="form-control form-control-sm reading-list-search"
          placeholder="Filter by title, description, tag, or author..."
          aria-label="Filter reading list"
          data-testid="reading-list-search"
          [value]="searchQuery()"
          (input)="onSearchInput($event)"
        />
        <button
          type="button"
          class="btn btn-sm btn-outline-danger reading-list-clear"
          data-testid="clear-bookmarks-button"
          [disabled]="totalCount() === 0"
          (click)="clearAll()"
        >
          <i class="ion-trash-a"></i> Clear All
        </button>
      </div>

      @if (totalCount() === 0) {
        <div class="article-preview reading-list-empty" data-testid="reading-list-empty">
          <p class="reading-list-empty-title"><i class="ion-bookmark"></i> Your reading list is empty.</p>
          <p class="reading-list-empty-subtitle">
            Bookmark articles from the feed or an article page to save them here for later.
          </p>
        </div>
      } @else {
        @for (article of filteredBookmarks(); track article.slug) {
          <div class="article-preview" data-testid="reading-list-item">
            <div class="article-meta">
              <a [routerLink]="['/profile', article.authorUsername]">
                <img [src]="article.authorImage | defaultImage" />
              </a>

              <div class="info">
                <a class="author" [routerLink]="['/profile', article.authorUsername]">
                  {{ article.authorUsername }}
                </a>
                <span class="date">
                  {{ article.createdAt | date: 'longDate' }}
                </span>
              </div>

              <app-bookmark-button [article]="article" class="pull-xs-right" />
            </div>

            <a [routerLink]="['/article', article.slug]" class="preview-link">
              <h1>{{ article.title }}</h1>
              <p>{{ article.description }}</p>
              <span>Read more...</span>
              <ul class="tag-list">
                @for (tag of article.tagList; track tag) {
                  <li class="tag-default tag-pill tag-outline">
                    {{ tag }}
                  </li>
                }
              </ul>
            </a>
          </div>
        } @empty {
          <div class="article-preview reading-list-no-results" data-testid="reading-list-no-results">
            No saved articles match "{{ searchQuery() }}".
          </div>
        }
      }
    </div>
  `,
  styles: `
    .reading-list-toolbar {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 1rem 0;
      border-top: 1px solid rgba(0, 0, 0, 0.1);
    }

    .reading-list-search {
      flex: 1;
    }

    .reading-list-clear {
      white-space: nowrap;
    }

    .reading-list-empty {
      text-align: center;
      padding: 2.5rem 1rem;
      color: #6c757d;
    }

    .reading-list-empty-title {
      font-size: 1.1rem;
      font-weight: 600;
      margin-bottom: 0.35rem;
      color: #373a3c;
    }

    .reading-list-empty-subtitle {
      margin-bottom: 0;
    }

    .reading-list-no-results {
      color: #6c757d;
    }
  `,
  imports: [DatePipe, RouterLink, BookmarkButtonComponent, DefaultImagePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReadingListComponent {
  private readonly bookmarkService = inject(BookmarkService);

  searchQuery = signal('');
  totalCount = this.bookmarkService.count;
  filteredBookmarks = computed(() => this.bookmarkService.filter(this.searchQuery()));

  onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchQuery.set(target.value);
  }

  clearAll(): void {
    this.bookmarkService.clearAll();
    this.searchQuery.set('');
  }
}
