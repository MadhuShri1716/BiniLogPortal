import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-dashboard-redirect',
  standalone: true,
  imports: [CommonModule],
  template: ''
})
export class DashboardRedirectComponent implements OnInit {

  constructor(private router: Router) {}

  ngOnInit(): void {
    const role = localStorage.getItem('role');

    if (role === 'layer2') {
      this.router.navigate(['/dashboard/tech']);
    } else if (role === 'layer1') {
      this.router.navigate(['/dashboard/nontech']);
    } else if (role === 'layer3') {
      this.router.navigate(['/dashboard/admin']);
    } else {
      this.router.navigate(['/login']);
    }
  }
}