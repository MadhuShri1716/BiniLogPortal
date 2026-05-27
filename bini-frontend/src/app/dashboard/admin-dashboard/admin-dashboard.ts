import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { RequestService, IRequest, IDashboardStats } from '../../core/services/request';
import { AuthService } from '../../core/services/auth';
import { Subject } from 'rxjs';
import { takeUntil, finalize } from 'rxjs/operators';

export interface IUser {
  _id: string;
  name: string;
  email: string;
  role: 'layer1' | 'layer2' | 'layer3';
  createdAt: string;
}

type AdminTab = 'overview' | 'requests' | 'users';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-dashboard.html',
  styleUrls: ['./admin-dashboard.css']
})
export class AdminDashboardComponent implements OnInit, OnDestroy {

  // ── Tab state ──────────────────────────────────────────────────────────
  activeTab: AdminTab = 'overview';

  // ── Stats ──────────────────────────────────────────────────────────────
  stats: IDashboardStats | null = null;

  // ── Requests ───────────────────────────────────────────────────────────
  requests: IRequest[] = [];
  requestsLoading = false;
  requestsError: string | null = null;
  reqStatusFilter = 'all';
  reqSectionFilter = 'all';
  reqPriorityFilter = 'all';
  reqSearch = '';
  reqPage = 1;
  reqPageSize = 15;
  reqTotalPages = 1;
  reqTotal = 0;
  selectedRequest: IRequest | null = null;
  showRequestModal = false;

  // ── Users ──────────────────────────────────────────────────────────────
  users: IUser[] = [];
  usersLoading = false;
  usersError: string | null = null;
  userRoleFilter = 'all';
  userSearch = '';
  userPage = 1;
  userPageSize = 15;
  userTotalPages = 1;
  userTotal = 0;

  // ── Add User Modal ─────────────────────────────────────────────────────
  showAddUserModal = false;
  addUserMode: 'single' | 'bulk' = 'single';

  // Single user form
  newUser = { name: '', email: '', password: '', role: 'layer1' };
  addUserLoading = false;
  addUserError: string | null = null;
  addUserSuccess: string | null = null;

  // Bulk CSV
  csvFile: File | null = null;
  csvPreview: any[] = [];
  csvError: string | null = null;
  bulkLoading = false;
  bulkResult: { created: string[], skipped: string[], errors: any[] } | null = null;

  // ── Delete User ────────────────────────────────────────────────────────
  showDeleteConfirm = false;
  userToDelete: IUser | null = null;

  // ── Edit Role ──────────────────────────────────────────────────────────
  showEditRoleModal = false;
  userToEdit: IUser | null = null;
  editRole = '';

  // ── Approve Request modal ──────────────────────────────────────────────
  showApproveConfirm = false;
  requestToApprove: IRequest | null = null;

  private readonly API = 'http://localhost:5000/api';
  private destroy$ = new Subject<void>();

  constructor(
    private requestService: RequestService,
    private authService: AuthService,
    private http: HttpClient,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadStats();
    this.loadRequests();
    this.loadUsers();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ── Auth header helper ─────────────────────────────────────────────────
  private get authHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  // ── Tab ────────────────────────────────────────────────────────────────
  setTab(tab: AdminTab): void {
    this.activeTab = tab;
  }

  // ── Stats ──────────────────────────────────────────────────────────────
  loadStats(): void {
    this.requestService.getDashboardStats()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: s => { this.stats = s; this.cdr.detectChanges(); },
        error: () => {}
      });
  }

  // ── Requests ───────────────────────────────────────────────────────────
  loadRequests(): void {
    this.requestsLoading = true;
    this.requestsError = null;

    let params = new HttpParams()
      .set('page', this.reqPage.toString())
      .set('limit', this.reqPageSize.toString());
    if (this.reqStatusFilter   !== 'all') params = params.set('status',   this.reqStatusFilter);
    if (this.reqSectionFilter  !== 'all') params = params.set('section',  this.reqSectionFilter);
    if (this.reqPriorityFilter !== 'all') params = params.set('priority', this.reqPriorityFilter);

    this.http.get<any>(`${this.API}/requests`, { headers: this.authHeaders, params })
      .pipe(takeUntil(this.destroy$), finalize(() => { this.requestsLoading = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: r => { this.requests = r.data || []; this.reqTotalPages = r.totalPages || 1; this.reqTotal = r.total || 0; },
        error: () => { this.requestsError = 'Failed to load requests'; }
      });
  }

  onReqFilterChange(): void { this.reqPage = 1; this.loadRequests(); }
  onReqSearch(q: string): void { this.reqSearch = q.toLowerCase(); }

  get filteredRequests(): IRequest[] {
    if (!this.reqSearch) return this.requests;
    return this.requests.filter(r =>
      r.title.toLowerCase().includes(this.reqSearch) ||
      r._id.toLowerCase().includes(this.reqSearch)
    );
  }

  viewRequest(r: IRequest): void { this.selectedRequest = r; this.showRequestModal = true; }
  closeRequestModal(): void { this.selectedRequest = null; this.showRequestModal = false; }

  approveRequest(r: IRequest): void { this.requestToApprove = r; this.showApproveConfirm = true; }
  cancelApprove(): void { this.requestToApprove = null; this.showApproveConfirm = false; }

  confirmApprove(): void {
    if (!this.requestToApprove) return;
    this.http.put(`${this.API}/requests/${this.requestToApprove._id}/approve`, {}, { headers: this.authHeaders })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => { this.cancelApprove(); this.closeRequestModal(); this.loadRequests(); this.loadStats(); },
        error: (e) => alert('Failed to approve: ' + (e.error?.message || ''))
      });
  }

  reqGoToPage(p: number): void {
    if (p >= 1 && p <= this.reqTotalPages) { this.reqPage = p; this.loadRequests(); }
  }

  // ── Users ──────────────────────────────────────────────────────────────
  loadUsers(): void {
    this.usersLoading = true;
    this.usersError = null;

    let params = new HttpParams()
      .set('page', this.userPage.toString())
      .set('limit', this.userPageSize.toString());
    if (this.userRoleFilter !== 'all') params = params.set('role', this.userRoleFilter);
    if (this.userSearch)               params = params.set('search', this.userSearch);

    this.http.get<any>(`${this.API}/users`, { headers: this.authHeaders, params })
      .pipe(takeUntil(this.destroy$), finalize(() => { this.usersLoading = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: r => { this.users = r.data || []; this.userTotalPages = r.totalPages || 1; this.userTotal = r.total || 0; },
        error: () => { this.usersError = 'Failed to load users'; }
      });
  }

  onUserFilterChange(): void { this.userPage = 1; this.loadUsers(); }
  onUserSearch(q: string): void { this.userSearch = q; this.userPage = 1; this.loadUsers(); }
  userGoToPage(p: number): void {
    if (p >= 1 && p <= this.userTotalPages) { this.userPage = p; this.loadUsers(); }
  }

  // ── Add User Modal ─────────────────────────────────────────────────────
  openAddUserModal(mode: 'single' | 'bulk' = 'single'): void {
    this.addUserMode = mode;
    this.showAddUserModal = true;
    this.resetAddUserForm();
  }

  closeAddUserModal(): void {
    this.showAddUserModal = false;
    this.resetAddUserForm();
  }

  resetAddUserForm(): void {
    this.newUser = { name: '', email: '', password: '', role: 'layer1' };
    this.addUserError = null;
    this.addUserSuccess = null;
    this.addUserLoading = false;
    this.csvFile = null;
    this.csvPreview = [];
    this.csvError = null;
    this.bulkResult = null;
    this.bulkLoading = false;
  }

  submitSingleUser(): void {
    const { name, email, password, role } = this.newUser;
    if (!name || !email || !password || !role) {
      this.addUserError = 'All fields are required'; return;
    }
    this.addUserLoading = true;
    this.addUserError = null;
    this.addUserSuccess = null;

    this.http.post<any>(`${this.API}/users`, this.newUser, { headers: this.authHeaders })
      .pipe(takeUntil(this.destroy$), finalize(() => { this.addUserLoading = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: () => {
          this.addUserSuccess = `User "${name}" created successfully!`;
          this.newUser = { name: '', email: '', password: '', role: 'layer1' };
          this.loadUsers();
        },
        error: e => { this.addUserError = e.error?.message || 'Failed to create user'; }
      });
  }

  // ── CSV Bulk ───────────────────────────────────────────────────────────
  onCsvFileChange(event: any): void {
    this.csvError = null;
    this.csvPreview = [];
    this.bulkResult = null;
    const file = event.target.files?.[0];
    if (!file) return;
    this.csvFile = file;

    const reader = new FileReader();
    reader.onload = (e: any) => {
      try {
        const text: string = e.target.result;
        const lines = text.trim().split('\n').filter(l => l.trim());
        if (lines.length < 2) { this.csvError = 'CSV must have a header row and at least one data row'; return; }

        const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/"/g, ''));
        const required = ['name', 'email', 'password', 'role'];
        const missing = required.filter(r => !headers.includes(r));
        if (missing.length) { this.csvError = `Missing columns: ${missing.join(', ')}`; return; }

        this.csvPreview = lines.slice(1).map(line => {
          const vals = line.split(',').map(v => v.trim().replace(/"/g, ''));
          const obj: any = {};
          headers.forEach((h, i) => obj[h] = vals[i] || '');
          return obj;
        }).slice(0, 5); // preview first 5

        this.cdr.detectChanges();
      } catch {
        this.csvError = 'Failed to parse CSV';
      }
    };
    reader.readAsText(file);
  }

  submitBulkUsers(): void {
    if (!this.csvFile) { this.csvError = 'Please select a CSV file'; return; }
    this.bulkLoading = true;
    this.csvError = null;

    const reader = new FileReader();
    reader.onload = (e: any) => {
      const text: string = e.target.result;
      const lines = text.trim().split('\n').filter(l => l.trim());
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/"/g, ''));
      const users = lines.slice(1).map(line => {
        const vals = line.split(',').map(v => v.trim().replace(/"/g, ''));
        const obj: any = {};
        headers.forEach((h, i) => obj[h] = vals[i] || '');
        return obj;
      });

      this.http.post<any>(`${this.API}/users/bulk`, { users }, { headers: this.authHeaders })
        .pipe(takeUntil(this.destroy$), finalize(() => { this.bulkLoading = false; this.cdr.detectChanges(); }))
        .subscribe({
          next: r => { this.bulkResult = r; this.loadUsers(); },
          error: err => { this.csvError = err.error?.message || 'Bulk import failed'; }
        });
    };
    reader.readAsText(this.csvFile);
  }

  downloadCsvTemplate(): void {
    const csv = 'name,email,password,role\nJohn Doe,john@example.com,password123,layer1\nJane Smith,jane@example.com,password123,layer2';
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'users-template.csv'; a.click();
    URL.revokeObjectURL(url);
  }

  // ── Delete User ────────────────────────────────────────────────────────
  confirmDeleteUser(user: IUser): void { this.userToDelete = user; this.showDeleteConfirm = true; }
  cancelDelete(): void { this.userToDelete = null; this.showDeleteConfirm = false; }

  executeDeleteUser(): void {
    if (!this.userToDelete) return;
    this.http.delete(`${this.API}/users/${this.userToDelete._id}`, { headers: this.authHeaders })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => { this.cancelDelete(); this.loadUsers(); },
        error: e => alert('Failed to delete: ' + (e.error?.message || ''))
      });
  }

  // ── Edit Role ──────────────────────────────────────────────────────────
  openEditRole(user: IUser): void { this.userToEdit = user; this.editRole = user.role; this.showEditRoleModal = true; }
  closeEditRole(): void { this.userToEdit = null; this.showEditRoleModal = false; }

  saveRole(): void {
    if (!this.userToEdit) return;
    this.http.put(`${this.API}/users/${this.userToEdit._id}/role`, { role: this.editRole }, { headers: this.authHeaders })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => { this.closeEditRole(); this.loadUsers(); },
        error: e => alert('Failed to update role: ' + (e.error?.message || ''))
      });
  }

  // ── Helpers ────────────────────────────────────────────────────────────
  getRoleLabel(role: string): string {
    const m: any = { layer1: 'Requester', layer2: 'Tech Support', layer3: 'Admin' };
    return m[role] || role;
  }

  getRoleBadgeClass(role: string): string {
    const m: any = { layer1: 'role-layer1', layer2: 'role-layer2', layer3: 'role-layer3' };
    return m[role] || '';
  }

  getStatusClass(status: string): string {
    const m: any = { open: 'badge-open', assigned: 'badge-assigned', in_progress: 'badge-in-progress', resolved: 'badge-resolved', closed: 'badge-closed' };
    return m[status] || '';
  }

  getPriorityClass(priority: string): string {
    const m: any = { low: 'priority-low', medium: 'priority-medium', high: 'priority-high' };
    return m[priority] || '';
  }

  formatStatus(s: string): string {
    return s?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || '';
  }

  formatDate(d: string): string {
    if (!d) return 'N/A';
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  getTimeElapsed(d: string): string {
    if (!d) return '';
    const diff = Date.now() - new Date(d).getTime();
    const m = Math.floor(diff / 60000), h = Math.floor(m / 60), days = Math.floor(h / 24);
    if (m < 1) return 'just now';
    if (m < 60) return `${m}m ago`;
    if (h < 24) return `${h}h ago`;
    return `${days}d ago`;
  }

  getInitials(name: string): string {
    return name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?';
  }

  // Stats chart bar width helper
  getBarWidth(value: number, max: number): string {
    if (!max) return '0%';
    return Math.round((value / max) * 100) + '%';
  }

  get maxSectionCount(): number {
    if (!this.stats?.sectionStats?.length) return 1;
    return Math.max(...this.stats.sectionStats.map(s => s.count));
  }

  paginationArray(total: number, current: number): (number | string)[] {
    const pages: (number | string)[] = [];
    if (total <= 5) { for (let i = 1; i <= total; i++) pages.push(i); }
    else {
      pages.push(1);
      if (current > 3) pages.push('...');
      for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) pages.push(i);
      if (current < total - 2) pages.push('...');
      pages.push(total);
    }
    return pages;
  }

  get reqPagination() { return this.paginationArray(this.reqTotalPages, this.reqPage); }
  get userPagination() { return this.paginationArray(this.userTotalPages, this.userPage); }
}