import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class LoginComponent {

  loginForm: FormGroup;
  selectedRole: string = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });
  }

  selectRole(role: string) {
    this.selectedRole = role;
  }

  onSubmit() {
    if (this.loginForm.invalid) return;

    // ✅ FIX: Try logging in first — if user is admin (layer3),
    // backend bypasses selectedRole entirely. Only block if
    // selectedRole is missing AND the response comes back as non-admin.
    const payload = {
      ...this.loginForm.value,
      selectedRole: this.selectedRole || 'layer1' // send a dummy value; admin ignores it
    };

    this.authService.login(payload).subscribe({
      next: (res: any) => {
        this.authService.storeToken(res.token);

        // ✅ FIX: Always use the role returned from backend (most reliable)
        const role = res.role || res.user?.role;

        if (!role) {
          alert('Login failed: no role returned');
          return;
        }

        localStorage.setItem('role', role);

        // ✅ FIX: Admin (layer3) goes straight to /dashboard — no role check needed
        if (role === 'layer3') {
          this.router.navigate(['/dashboard']);
          return;
        }

        // For layer1/layer2 — enforce that they picked the right role
        if (this.selectedRole && role !== this.selectedRole) {
          alert('Role mismatch. Please select the correct role.');
          localStorage.removeItem('role');
          this.authService.logout();
          return;
        }

        // ✅ FIX: Warn non-admin users if they skipped role selection
        if (!this.selectedRole) {
          alert('Please select Tech or Non-Tech before signing in.');
          localStorage.removeItem('role');
          return;
        }

        this.router.navigate(['/dashboard']);
      },
      error: (err: any) => {
        alert(err.error?.message || 'Login failed');
      }
    });
  }
}