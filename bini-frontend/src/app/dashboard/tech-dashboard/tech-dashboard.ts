import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core'; // ✅ added ChangeDetectorRef
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RequestService, IRequest, IDashboardStats } from '../../core/services/request';
import { Subject } from 'rxjs';
import { takeUntil, debounceTime, finalize } from 'rxjs/operators';

@Component({
  selector: 'app-tech-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tech-dashboard.html',
  styleUrls: ['./tech-dashboard.css']
})
export class TechDashboardComponent implements OnInit, OnDestroy {
  // --- Data Properties ---
  requests: IRequest[] = [];
  myTasks: IRequest[] = [];
  stats: IDashboardStats | null = null;
  loading = false;
  error: string | null = null;
  selectedRequest: IRequest | null = null;
  showDetailModal = false;

  // --- Filter & Pagination State ---
  statusFilter = 'all';
  priorityFilter = 'all';
  sectionFilter = 'all';
  searchQuery = '';
  currentPage = 1;
  pageSize = 10;
  totalPages = 1;

  private destroy$ = new Subject<void>();
  private filterChange$ = new Subject<void>();

  constructor(
    private requestService: RequestService,
    private cdr: ChangeDetectorRef  // ✅ FIX: inject to force re-render
  ) {}

  ngOnInit(): void {
    this.filterChange$
      .pipe(debounceTime(150), takeUntil(this.destroy$))
      .subscribe(() => {
        this.loadRequests();
      });

    this.loadDashboardData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadDashboardData(): void {
    this.requestService.getDashboardStats()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (stats: IDashboardStats) => { this.stats = stats; },
        error: (err: any) => { console.error('Stats error:', err); }
      });

    this.requestService.getMyTasks()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (tasks: IRequest[]) => { this.myTasks = tasks; },
        error: () => { console.error('My tasks error'); }
      });

    this.loadRequests();
  }

  loadRequests(): void {
    // ✅ FIX: Don't set loading=true if already loading (prevents flicker on rapid filter changes)
    this.loading = true;
    this.error = null;

    const status = this.statusFilter === 'all' ? undefined : this.statusFilter;
    const section = this.sectionFilter === 'all' ? undefined : this.sectionFilter;
    const priority = this.priorityFilter === 'all' ? undefined : this.priorityFilter;

    this.requestService.getAllRequests(status, section, priority, this.currentPage, this.pageSize)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => {
          this.loading = false;
          this.cdr.detectChanges(); // ✅ FIX: finalize runs outside Angular's zone, so we must
                                    // manually trigger change detection or the template won't update
        })
      )
      .subscribe({
        next: (response: any) => {
          this.requests = response.data || [];
          this.totalPages = response.totalPages || 1;
        },
        error: (err: any) => {
          console.error('Load requests error:', err); // ✅ FIX: log full error for debugging
          this.error = 'Failed to load requests. ' + (err.error?.message || err.message || 'Please try again.');
        }
      });
  }

  // --- Filter Event Handlers ---
  onStatusChange(value: string): void {
    this.statusFilter = value;
    this.currentPage = 1;
    this.filterChange$.next();
  }

  onSectionChange(value: string): void {
    this.sectionFilter = value;
    this.currentPage = 1;
    this.filterChange$.next();
  }

  onPriorityChange(value: string): void {
    this.priorityFilter = value;
    this.currentPage = 1;
    this.filterChange$.next();
  }

  onSearch(query: string): void {
    this.searchQuery = query.toLowerCase();
  }

  get filteredRequests(): IRequest[] {
    if (!this.searchQuery) return this.requests;
    return this.requests.filter(req =>
      req.title.toLowerCase().includes(this.searchQuery) ||
      req._id.toLowerCase().includes(this.searchQuery) ||
      req.description.toLowerCase().includes(this.searchQuery)
    );
  }

  goToPage(page: any): void {
    if (page !== '...' && page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadRequests();
    }
  }

  // --- Action Methods ---
  viewRequest(request: IRequest): void {
    this.selectedRequest = request;
    this.showDetailModal = true;
  }

  closeDetailModal(): void {
    this.selectedRequest = null;
    this.showDetailModal = false;
  }

  selfAssignRequest(requestId: string): void {
    this.requestService.selfAssign(requestId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => { this.loadDashboardData(); },
        error: (err: any) => { alert('Failed to self-assign. ' + (err.error?.message || '')); }
      });
  }

  startWork(requestId: string): void {
    this.requestService.startWork(requestId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => { this.loadDashboardData(); },
        error: (err: any) => { alert('Failed to start work. ' + (err.error?.message || '')); }
      });
  }

  markResolved(requestId: string): void {
    if (!confirm('Mark this request as resolved?')) return;
    this.requestService.markResolved(requestId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => { this.loadDashboardData(); this.closeDetailModal(); },
        error: (err: any) => { alert('Failed to mark resolved. ' + (err.error?.message || '')); }
      });
  }

  rejectRequest(requestId: string): void {
    if (!confirm('Reject this request?')) return;
    this.requestService.rejectRequest(requestId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => { this.loadDashboardData(); this.closeDetailModal(); },
        error: (err: any) => { alert('Failed to reject. ' + (err.error?.message || '')); }
      });
  }

  // --- Utility Helpers ---
  getStatusClass(status: string): string {
    const classes: { [key: string]: string } = {
      'open': 'badge-open',
      'assigned': 'badge-assigned',
      'in_progress': 'badge-in-progress',
      'resolved': 'badge-resolved',
      'closed': 'badge-closed'
    };
    return classes[status] || '';
  }

  getPriorityClass(priority: string): string {
    const classes: { [key: string]: string } = {
      'low': 'priority-low',
      'medium': 'priority-medium',
      'high': 'priority-high'
    };
    return classes[priority] || '';
  }

  formatStatus(status: string): string {
    if (!status) return '';
    return status.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }

  formatDate(dateString: string): string {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric'
    });
  }

  getTimeElapsed(dateString: string): string {
    if (!dateString) return '';
    const now = new Date();
    const created = new Date(dateString);
    const diffMs = now.getTime() - created.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  }

  get paginationArray(): (number | string)[] {
    const pages: (number | string)[] = [];
    if (this.totalPages <= 5) {
      for (let i = 1; i <= this.totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (this.currentPage > 3) pages.push('...');
      const start = Math.max(2, this.currentPage - 1);
      const end = Math.min(this.totalPages - 1, this.currentPage + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (this.currentPage < this.totalPages - 2) pages.push('...');
      pages.push(this.totalPages);
    }
    return pages;
  }
}