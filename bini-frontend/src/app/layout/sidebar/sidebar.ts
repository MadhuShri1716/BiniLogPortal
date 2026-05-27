import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css'
})
export class SidebarComponent implements OnInit {
  userName = '';
  userRole = '';
  userInitials = '';

  constructor(private authService: AuthService) {}

  ngOnInit(): void {
    const user = this.authService.getCurrentUser();
    if (user) {
      this.userName = user.name || user.email || 'User';
      this.userRole = user.role || '';
      // Build initials from name (e.g. "John Doe" → "JD")
      this.userInitials = this.userName
        .split(' ')
        .map((n: string) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
    }
  }

  formatRole(role: string): string {
    const labels: { [key: string]: string } = {
      'layer1': 'Requester',
      'layer2': 'Tech Support',
      'layer3': 'Admin',
      'admin':  'Admin'
    };
    return labels[role] || role;
  }

  signOut(): void {
    this.authService.logout();
  }
}