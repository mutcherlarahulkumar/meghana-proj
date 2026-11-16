import { TestBed } from '@angular/core/testing';
import { provideRouter, ActivatedRoute, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { GoalFormComponent } from './goal-form.component';
import { GoalService } from './goal.service';
import { Goal, GoalInput } from './goal.model';

describe('Goal form', () => {
  let component: GoalFormComponent;
  let api: { create: jest.Mock; update: jest.Mock };
  let popup: jest.SpyInstance;
  let navigate: jest.SpyInstance;
  const goal: GoalInput = {
    title: 'Read more',
    description: 'Read every evening.',
    category: 'Learning',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    status: 'pending',
  };
  beforeEach(() => {
    api = {
      create: jest.fn().mockReturnValue(of({ id: 1, ...goal })),
      update: jest.fn().mockReturnValue(of({ id: 1, ...goal })),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => null } } } },
        { provide: GoalService, useValue: api },
      ],
    });
    popup = jest.spyOn(window, 'alert').mockImplementation(() => {});
    navigate = jest.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    component = TestBed.createComponent(GoalFormComponent).componentInstance;
  });
  afterEach(() => jest.restoreAllMocks());
  it('blocks empty submission and asks for all fields', () => {
    component.save();
    expect(popup).toHaveBeenCalledWith('Enter all fields');
    expect(api.create).not.toHaveBeenCalled();
  });
  it.each(['title', 'description', 'category', 'startDate', 'endDate', 'status'] as const)(
    'blocks missing %s',
    (field) => {
      component.form.setValue({ ...goal, [field]: '' });
      component.save();
      expect(popup).toHaveBeenCalledWith('Enter all fields');
      expect(api.create).not.toHaveBeenCalled();
    },
  );
  it.each(['title', 'description', 'category'] as const)('blocks whitespace-only %s', (field) => {
    component.form.setValue({ ...goal, [field]: '   ' });
    component.save();
    expect(popup).toHaveBeenCalledWith('Enter all fields');
    expect(api.create).not.toHaveBeenCalled();
  });
  it('rejects end date before start date', () => {
    component.form.setValue({ ...goal, endDate: '2025-01-01' });
    component.save();
    expect(component.form.hasError('dateOrder')).toBe(true);
    expect(api.create).not.toHaveBeenCalled();
    expect(popup).toHaveBeenCalledWith('End date must be on or after start date.');
  });
  it('accepts a description of exactly 5000 characters', () => {
    component.form.setValue({ ...goal, description: 'a'.repeat(5000) });
    expect(component.form.valid).toBe(true);
  });
  it('blocks a description exceeding 5000 characters', () => {
    component.form.setValue({ ...goal, description: 'a'.repeat(5001) });
    component.save();
    expect(api.create).not.toHaveBeenCalled();
    expect(popup).toHaveBeenCalledWith('Description must not exceed 5000 characters.');
  });
  it('shows the maximum length and live character count', () => {
    const fixture = TestBed.createComponent(GoalFormComponent);
    fixture.componentInstance.form.controls.description.setValue('Hello');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#description-help').textContent).toContain(
      '5 / 5000',
    );
    expect(fixture.nativeElement.querySelector('textarea').maxLength).toBe(5000);
  });
  it('waits for a successful save before showing confirmation and navigating', () => {
    const response = new Subject<Goal>();
    api.create.mockReturnValue(response);
    component.form.setValue(goal);
    component.save();
    expect(popup).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    component.save();
    expect(api.create).toHaveBeenCalledTimes(1);
    response.next({ id: 1, ...goal });
    expect(popup).toHaveBeenCalledWith('Your goal has been successfully saved');
    expect(navigate).toHaveBeenCalledWith(['/goals', 1]);
  });
  it('shows the same success popup after an update', () => {
    component.id = '1';
    component.form.setValue(goal);
    component.save();
    expect(api.update).toHaveBeenCalledWith('1', goal);
    expect(popup).toHaveBeenCalledWith('Your goal has been successfully saved');
  });
  it('does not show success or navigate when saving fails', () => {
    api.create.mockReturnValue(throwError(() => new Error('offline')));
    component.form.setValue(goal);
    component.save();
    expect(popup).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    expect(component.error).toContain('Could not save');
    expect(component.busy).toBe(false);
  });
});
