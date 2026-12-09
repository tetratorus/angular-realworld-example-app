import { computed, Injectable, signal } from '@angular/core';
import { Article } from '../models/article.model';

export const BOOKMARKS_STORAGE_KEY = 'conduit_bookmarks';

export interface BookmarkedArticle {
  slug: string;
  title: string;
  description: string;
  authorUsername: string;
  authorImage?: string | null;
  tagList: string[];
  createdAt: string;
}

export function toBookmarkedArticle(article: Article | BookmarkedArticle): BookmarkedArticle {
  if ('author' in article) {
    return {
      slug: article.slug,
      title: article.title,
      description: article.description,
      authorUsername: article.author.username,
      authorImage: article.author.image,
      tagList: [...article.tagList],
      createdAt: article.createdAt,
    };
  }

  return {
    slug: article.slug,
    title: article.title,
    description: article.description,
    authorUsername: article.authorUsername,
    authorImage: article.authorImage,
    tagList: [...article.tagList],
    createdAt: article.createdAt,
  };
}

export function matchesBookmarkQuery(bookmark: BookmarkedArticle, query: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return true;
  }

  return (
    bookmark.title.toLowerCase().includes(normalized) ||
    bookmark.description.toLowerCase().includes(normalized) ||
    bookmark.authorUsername.toLowerCase().includes(normalized) ||
    bookmark.tagList.some(tag => tag.toLowerCase().includes(normalized))
  );
}

@Injectable({ providedIn: 'root' })
export class BookmarkService {
  private readonly _bookmarks = signal<BookmarkedArticle[]>(this.loadFromStorage());

  readonly bookmarks = this._bookmarks.asReadonly();
  readonly count = computed(() => this._bookmarks().length);

  isBookmarked(slug: string): boolean {
    return this._bookmarks().some(item => item.slug === slug);
  }

  toggle(article: Article | BookmarkedArticle): boolean {
    if (this.isBookmarked(article.slug)) {
      this.remove(article.slug);
      return false;
    }

    const summary = toBookmarkedArticle(article);
    const updated = [summary, ...this._bookmarks()];
    this._bookmarks.set(updated);
    this.saveToStorage(updated);
    return true;
  }

  remove(slug: string): void {
    const current = this._bookmarks();
    const updated = current.filter(item => item.slug !== slug);
    if (updated.length !== current.length) {
      this._bookmarks.set(updated);
      this.saveToStorage(updated);
    }
  }

  clearAll(): void {
    this._bookmarks.set([]);
    try {
      window.localStorage.removeItem(BOOKMARKS_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
  }

  filter(query: string): BookmarkedArticle[] {
    return this._bookmarks().filter(item => matchesBookmarkQuery(item, query));
  }

  private loadFromStorage(): BookmarkedArticle[] {
    try {
      const raw = window.localStorage.getItem(BOOKMARKS_STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed.filter(
        (item): item is BookmarkedArticle =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as BookmarkedArticle).slug === 'string' &&
          typeof (item as BookmarkedArticle).title === 'string' &&
          typeof (item as BookmarkedArticle).description === 'string' &&
          typeof (item as BookmarkedArticle).authorUsername === 'string' &&
          Array.isArray((item as BookmarkedArticle).tagList) &&
          typeof (item as BookmarkedArticle).createdAt === 'string',
      );
    } catch {
      return [];
    }
  }

  private saveToStorage(bookmarks: BookmarkedArticle[]): void {
    try {
      window.localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(bookmarks));
    } catch {
      // Ignore storage quota/access errors
    }
  }
}
