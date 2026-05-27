import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RequestService } from '../../core/services/request';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './notification.html',
  styleUrl: './notification.css'
})
export class NotificationsComponent implements OnInit {

  notifications: any[] = [];

  constructor(private requestService: RequestService) {}

  ngOnInit() {
    this.loadNotifications();
  }

  loadNotifications() {
    this.requestService.getNotifications()
      .subscribe((res:any) => {
        this.notifications = res;
      });
  }

  startWork(notification:any) {

    this.requestService.startWork(notification.request._id)
      .subscribe(() => {

        this.requestService
        .markNotificationRead(notification._id)
        .subscribe(() => {
          this.loadNotifications();
        });

      });

  }

  reject(notification:any) {

    this.requestService.rejectRequest(notification.request._id)
      .subscribe(() => {

        this.requestService
        .markNotificationRead(notification._id)
        .subscribe(() => {
          this.loadNotifications();
        });

      });

  }

}