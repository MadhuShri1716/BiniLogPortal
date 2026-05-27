import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

/**
 * Request DTO matching MongoDB schema
 */
export interface IRequest {
  _id: string;
  title: string;
  description: string;
  section: 'BINI' | 'W2F' | 'General';
  priority: 'low' | 'medium' | 'high';
  bugType: 'UI Bug' | 'Functional Bug' | 'Performance Issue' | 'Security Issue' | 'Crash';
  screenshot?: string;
  status: 'open' | 'assigned' | 'in_progress' | 'resolved' | 'closed';
  createdBy: IUser;
  assignedTo?: IUser;
  assignedBy?: IUser;
  timeline: ITimeline[];
  createdAt: string;
  updatedAt: string;
}

export interface IUser {
  _id: string;
  name: string;
  email: string;
  role: 'layer1' | 'layer2' | 'layer3';
}

export interface ITimeline {
  action: string;
  user?: IUser;
  date: string;
}

export interface INotification {
  _id: string;
  user: string;
  request: IRequest;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface IRequestResponse {
  total: number;
  currentPage: number;
  totalPages: number;
  data: IRequest[];
}

export interface IDashboardStats {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  closed: number;
  sectionStats: Array<{ _id: string; count: number }>;
  priorityStats: Array<{ _id: string; count: number }>;
}

@Injectable({
  providedIn: 'root'
})
export class RequestService {

  private API_URL = 'http://localhost:5000/api/requests';

  constructor(private http: HttpClient) {}

  getAllRequests(
    status?: string,
    section?: string,
    priority?: string,
    page: number = 1,
    limit: number = 100
  ): Observable<IRequestResponse> {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    if (section) params = params.set('section', section);
    if (priority) params = params.set('priority', priority);
    params = params.set('page', page.toString());
    params = params.set('limit', limit.toString());
    return this.http.get<IRequestResponse>(this.API_URL, { params });
  }

  getRequestsBySection(section: string, page: number = 1): Observable<IRequestResponse> {
    const params = new HttpParams()
      .set('section', section)
      .set('page', page.toString());
    return this.http.get<IRequestResponse>(this.API_URL, { params });
  }

  getDashboardStats(): Observable<IDashboardStats> {
    return this.http.get<IDashboardStats>(`${this.API_URL}/stats`);
  }

  getTechUsers(): Observable<IUser[]> {
    return this.http.get<IUser[]>(`${this.API_URL}/tech-users`);
  }

  getMyTasks(): Observable<IRequest[]> {
    return this.http.get<IRequest[]>(`${this.API_URL}/my-tasks`);
  }

  createRequest(data: FormData): Observable<IRequest> {
    return this.http.post<IRequest>(this.API_URL, data);
  }

  assignRequest(id: string, techId: string): Observable<IRequest> {
    return this.http.put<IRequest>(
      `${this.API_URL}/${id}/assign`,
      { techId }
    );
  }

  selfAssign(id: string): Observable<IRequest> {
    return this.http.put<IRequest>(
      `${this.API_URL}/${id}/self-assign`,
      {}
    );
  }

  startWork(id: string): Observable<IRequest> {
    return this.http.put<IRequest>(
      `${this.API_URL}/${id}/start`,
      {}
    );
  }

  markResolved(id: string): Observable<IRequest> {
    return this.http.put<IRequest>(
      `${this.API_URL}/${id}/resolve`,
      {}
    );
  }

  rejectRequest(id: string): Observable<IRequest> {
    return this.http.put<IRequest>(
      `${this.API_URL}/${id}/reject`,
      {}
    );
  }

  approveRequest(id: string): Observable<IRequest> {
    return this.http.put<IRequest>(
      `${this.API_URL}/${id}/approve`,
      {}
    );
  }

  getNotifications(): Observable<INotification[]> {
    return this.http.get<INotification[]>(`${this.API_URL}/notifications`);
  }

  markNotificationRead(id: string): Observable<any> {
    return this.http.put(
      `${this.API_URL}/notifications/${id}/read`,
      {}
    );
  }
}