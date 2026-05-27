import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core'; // ✅ added ChangeDetectorRef
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RequestService, IRequest, IUser, IDashboardStats } from '../../core/services/request';
import { Subject } from 'rxjs';
import { takeUntil, debounceTime, finalize } from 'rxjs/operators';

@Component({
  selector: 'app-nontech-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './nontech-dashboard.html',
  styleUrls: ['./nontech-dashboard.css']
})
export class NonTechDashboardComponent implements OnInit, OnDestroy {

  requests: IRequest[] = [];
  stats: IDashboardStats | null = null;
  techUsers: IUser[] = [];

  loading = false;
  error: string | null = null;
  selectedRequest: IRequest | null = null;
  showDetailModal = false;
  showBulkActionsModal = false;

  statusFilter = 'all';
  sectionFilter = 'all';
  searchQuery = '';

  currentPage = 1;
  pageSize = 15;
  totalPages = 1;

  selectedRequestIds: Set<string> = new Set();
  bulkStatus = 'resolved';
  bulkAssignTo: string | null = null;

  private destroy$ = new Subject<void>();
  private filterChange$ = new Subject<void>();

  // ✅ FIX: inject ChangeDetectorRef
  constructor(
    private requestService: RequestService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.filterChange$
      .pipe(debounceTime(150), takeUntil(this.destroy$))
      .subscribe(() => {
        this.currentPage = 1;
        this.selectedRequestIds.clear();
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

    this.loadRequests();

    this.requestService.getTechUsers()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (users: IUser[]) => { this.techUsers = users; },
        error: () => { console.error('Tech users error'); }
      });
  }

  loadRequests(): void {
    this.loading = true;
    this.error = null;

    const status = this.statusFilter === 'all' ? undefined : this.statusFilter;
    const section = this.sectionFilter === 'all' ? undefined : this.sectionFilter;

    this.requestService.getAllRequests(status, section, undefined, this.currentPage, this.pageSize)
      .pipe(
        takeUntil(this.destroy$),
        // ✅ FIX: finalize always runs + detectChanges forces Angular to re-render
        finalize(() => {
          this.loading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (response: any) => {
          this.requests = response.data || [];
          this.totalPages = response.totalPages || 1;
        },
        error: (err: any) => {
          console.error('Load requests error:', err);
          this.error = 'Failed to load requests. ' + (err.error?.message || err.message || 'Please try again.');
        }
      });
  }

  onStatusChange(value: string): void {
    this.statusFilter = value;
    this.filterChange$.next();
  }

  onSectionChange(value: string): void {
    this.sectionFilter = value;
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
      req.section.toLowerCase().includes(this.searchQuery)
    );
  }

  toggleRequestSelection(id: string): void {
    if (this.selectedRequestIds.has(id)) {
      this.selectedRequestIds.delete(id);
    } else {
      this.selectedRequestIds.add(id);
    }
  }

  toggleSelectAll(): void {
    if (this.selectedRequestIds.size === this.filteredRequests.length) {
      this.selectedRequestIds.clear();
    } else {
      this.filteredRequests.forEach(req => this.selectedRequestIds.add(req._id));
    }
  }

  isSelected(id: string): boolean {
    return this.selectedRequestIds.has(id);
  }

  get allSelected(): boolean {
    return this.filteredRequests.length > 0 &&
           this.selectedRequestIds.size === this.filteredRequests.length;
  }

  get someSelected(): boolean {
    return this.selectedRequestIds.size > 0 &&
           this.selectedRequestIds.size < this.filteredRequests.length;
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadRequests();
    }
  }

  viewRequest(request: IRequest): void {
    this.selectedRequest = request;
    this.showDetailModal = true;
  }

  closeDetailModal(): void {
    this.selectedRequest = null;
    this.showDetailModal = false;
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

  openBulkActionsModal(): void {
    if (this.selectedRequestIds.size === 0) {
      alert('Please select at least one request');
      return;
    }
    this.showBulkActionsModal = true;
  }

  closeBulkActionsModal(): void {
    this.showBulkActionsModal = false;
    this.bulkStatus = 'resolved';
    this.bulkAssignTo = null;
  }

  executeBulkAction(): void {
    if (!this.bulkStatus && !this.bulkAssignTo) {
      alert('Please select an action');
      return;
    }

    const selectedIds = Array.from(this.selectedRequestIds);
    const promises: Promise<any>[] = [];

    selectedIds.forEach(id => {
      if (this.bulkStatus === 'resolved') {
        promises.push(this.requestService.markResolved(id).toPromise() as Promise<any>);
      }
      if (this.bulkAssignTo) {
        promises.push(this.requestService.assignRequest(id, this.bulkAssignTo!).toPromise() as Promise<any>);
      }
    });

    Promise.all(promises).then(() => {
      this.loadDashboardData();
      this.selectedRequestIds.clear();
      this.closeBulkActionsModal();
      alert(`Bulk action completed on ${selectedIds.length} request(s)`);
    }).catch(err => {
      console.error('Bulk action error:', err);
      alert('Some bulk actions failed. Please try again.');
    });
  }

  exportToCSV(): void {
    const headers = ['ID', 'Title', 'Section', 'Status', 'Priority', 'Created', 'Created By'];
    const rows = this.filteredRequests.map(req => [
      req._id, req.title, req.section, req.status, req.priority,
      new Date(req.createdAt).toLocaleDateString(),
      req.createdBy?.name || ''
    ]);

    const csv = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `requests-${new Date().toISOString()}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  }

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

  formatStatus(status: string): string {
    return status.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }

  getPriorityColor(priority: string): string {
    const colors: { [key: string]: string } = {
      'low': '#10b981',
      'medium': '#f59e0b',
      'high': '#ef4444'
    };
    return colors[priority] || '#6b7280';
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric'
    });
  }

  getTimeElapsed(dateString: string): string {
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