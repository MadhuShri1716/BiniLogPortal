import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { RequestService } from '../../core/services/request';

@Component({
  selector: 'app-request-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './request-form.html',
  styleUrl: './request-form.css'
})
export class RequestFormComponent implements OnInit {

  form!: FormGroup;
  sectionName: string = '';

  constructor(
    private fb: FormBuilder,
    private requestService: RequestService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.form = this.fb.group({
      title: ['', Validators.required],
      description: ['', Validators.required],
      priority: ['medium', Validators.required]
    });
  }

  ngOnInit(): void {
    const url = this.router.url;

    if (url.includes('bini')) {
      this.sectionName = 'BINI';
    } else if (url.includes('w2f')) {
      this.sectionName = 'W2F';
    }
  }

  submit() {
  if (this.form.invalid) return;

  const payload = {
    ...this.form.value,
    section: this.sectionName
  };

  this.requestService.createRequest(payload).subscribe({
    next: () => {

      this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
        this.router.navigate(['/', this.sectionName.toLowerCase()]);
      });

    },
    error: (err: any) => {
      alert(err.error?.message || 'Failed to create request');
    }
  });
}
}