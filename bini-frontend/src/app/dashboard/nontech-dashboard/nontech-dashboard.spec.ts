import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NontechDashboard } from './nontech-dashboard';

describe('NontechDashboard', () => {
  let component: NontechDashboard;
  let fixture: ComponentFixture<NontechDashboard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NontechDashboard]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NontechDashboard);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
