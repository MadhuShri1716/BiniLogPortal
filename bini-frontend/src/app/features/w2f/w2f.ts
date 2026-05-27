import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { RequestService } from '../../core/services/request';
import { AuthService } from '../../core/services/auth';
import { ChangeDetectorRef } from '@angular/core';

@Component({
  selector: 'app-w2f',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './w2f.html',
  styleUrl: './w2f.css'
})
export class W2fComponent implements OnInit {

  currentUser: any;
  requests: any[] = [];
  displayedRequests: any[] = [];
  loading = false;
  techUsers: any[] = [];
  selectedTech: { [key: string]: string } = {};
  notifications: any[] = [];

  activeFilter: string = 'all';
  activeMenu: string | null = null;

  showModal = false;
  selectedFile: File | null = null;
  imagePreview: string | null = null;

  newRequest = {
    title: '',
    description: '',
    priority: 'low',
    bugType: 'UI Bug'
  };

  constructor(
    private requestService: RequestService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    this.loadRequests();
    this.loadTechUsers();
    this.loadNotifications();
  }

  loadRequests(): void {
  this.loading = true;

  this.requestService.getRequestsBySection('BINI')
    .subscribe({
      next: (res: any) => {
        this.requests = res.data.map((item: any) => ({
          ...item,
          isExpanded: false
        }));
        this.loading = false;
        this.applyFilter(); // ✅ preserves active filter
        this.cdr.detectChanges();
      },
      error: () => this.loading = false
    });
}

  loadTechUsers(){

    this.requestService.getTechUsers()
    .subscribe((res:any)=>{
      this.techUsers = res;
    });

  }

  loadNotifications() {

    this.requestService.getNotifications()
      .subscribe((res:any)=>{
        this.notifications = res;
      });

  }

  setFilter(status: string) {

    this.activeFilter = status;

    if (status === 'all') {
      this.displayedRequests = [...this.requests];
    } else {
      this.displayedRequests =
        this.requests.filter(r => r.status === status);
    }

  }

  applyFilter() {

    if (this.activeFilter === 'all') {
      this.displayedRequests = [...this.requests];
    } else {
      this.displayedRequests =
        this.requests.filter(r => r.status === this.activeFilter);
    }

  }

  getCount(status: string) {
    return this.requests.filter(r => r.status === status).length;
  }

  toggleMenu(id: string) {
    this.activeMenu = this.activeMenu === id ? null : id;
  }

  assignToMe(id: string) {

    this.requestService.startWork(id).subscribe({
      next: (updated: any) => {

        this.updateLocalRequest(updated);
        this.applyFilter();
        this.loadRequests();
        this.activeMenu = null;

      }
    });

  }

  markResolved(id: string) {

    this.requestService.markResolved(id).subscribe({
      next: (updated: any) => {

        this.updateLocalRequest(updated);
        this.applyFilter();
        this.loadRequests();
        this.activeMenu = null;

      }
    });

  }

  updateLocalRequest(updated: any) {

    const index = this.requests.findIndex(r => r._id === updated._id);

    if (index !== -1) {
      this.requests[index] = updated;
    }

  }

  assignTech(requestId: string) {

    const techId = this.selectedTech[requestId];

    if (!techId) return;

    this.requestService.assignRequest(requestId, techId)
      .subscribe({
        next: () => {
          this.loadRequests();
        }
      });

  }

  toggleCard(req: any) {
    req.isExpanded = !req.isExpanded;
  }

  openModal() {
    this.showModal = true;
  }

  closeModal() {
    this.showModal = false;
    this.resetForm();
  }

  onFileSelected(event: any) {

    const file = event.target.files[0];
    this.selectedFile = file;

    if (file) {

      const reader = new FileReader();

      reader.onload = () => {
        this.imagePreview = reader.result as string;
      };

      reader.readAsDataURL(file);

    }

  }

  createRequest() {

    const formData = new FormData();

    formData.append('title', this.newRequest.title);
    formData.append('description', this.newRequest.description);
    formData.append('section', 'W2F');
    formData.append('priority', this.newRequest.priority);
    formData.append('bugType', this.newRequest.bugType);

    if (this.selectedFile) {
      formData.append('screenshot', this.selectedFile);
    }

    this.requestService.createRequest(formData)
      .subscribe({
        next: () => {
          this.closeModal();
          this.loadRequests();
        }
      });

  }

  canUseDropdown(): boolean {

    return this.currentUser?.role === 'layer2' ||
           this.currentUser?.role === 'admin';

  }

  resetForm() {

    this.newRequest = {
      title: '',
      description: '',
      priority: 'low',
      bugType: 'UI Bug'
    };

    this.selectedFile = null;
    this.imagePreview = null;

  }

}