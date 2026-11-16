import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { Subject, throwError } from 'rxjs';
import { GoalDetailComponent } from './goal-detail.component';
import { GoalService } from './goal.service';

describe('Goal deletion feedback', () => {
  let component: GoalDetailComponent;
  let api: { delete: jest.Mock };
  let popup: jest.SpyInstance;
  let navigate: jest.SpyInstance;
  beforeEach(() => {
    api = { delete: jest.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: {} },
        { provide: GoalService, useValue: api },
      ],
    });
    popup = jest.spyOn(window, 'alert').mockImplementation(() => {});
    navigate = jest.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    component = TestBed.createComponent(GoalDetailComponent).componentInstance;
    component.goal = {
      id: 1,
      title: 'Read more',
      description: 'Read daily',
      category: 'Learning',
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      status: 'pending',
    };
  });
  afterEach(() => jest.restoreAllMocks());
  it('shows a popup and navigates only after successful deletion', () => {
    const response = new Subject<void>();
    api.delete.mockReturnValue(response);
    component.remove();
    component.remove();
    expect(api.delete).toHaveBeenCalledTimes(1);
    expect(popup).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    response.next();
    expect(popup).toHaveBeenCalledWith('Your goal has been successfully deleted');
    expect(navigate).toHaveBeenCalledWith(['/goals']);
  });
  it('keeps the goal and shows no success popup on failure', () => {
    api.delete.mockReturnValue(throwError(() => new Error('offline')));
    component.remove();
    expect(popup).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    expect(component.error).toContain('Could not delete');
    expect(component.busy).toBe(false);
  });
});
