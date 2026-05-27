import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RequestService } from '../../core/services/request';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './topbar.html',
  styleUrl: './topbar.css',
})
export class TopbarComponent implements OnInit {

  notifications: any[] = [];
  showNotifications = false;

  constructor(private requestService: RequestService) {}

  ngOnInit(): void {
    this.loadNotifications();
  }

  loadNotifications() {
    this.requestService.getNotifications()
      .subscribe((res:any)=>{
        this.notifications = res;
        console.log("Notifications:", this.notifications);
      });
  }

  toggleNotifications(){
    this.showNotifications = !this.showNotifications;
  }

 startWork(notification:any){

  // remove notification immediately (UI)
  this.notifications = this.notifications
    .filter(n => n._id !== notification._id);

  // then run APIs
  this.requestService.startWork(notification.request._id)
  .subscribe(()=>{

    this.requestService
      .markNotificationRead(notification._id)
      .subscribe();

  });

}

rejectRequest(notification:any){

  // remove notification immediately
  this.notifications = this.notifications
    .filter(n => n._id !== notification._id);

  this.requestService.rejectRequest(notification.request._id)
  .subscribe(()=>{

    this.requestService
      .markNotificationRead(notification._id)
      .subscribe();

  });

}

}