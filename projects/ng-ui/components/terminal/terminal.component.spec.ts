import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TerminalComponent } from './terminal.component';

describe('TerminalComponent', () => {
  let fixture: ComponentFixture<TerminalComponent>;
  let component: TerminalComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TerminalComponent] });
    fixture = TestBed.createComponent(TerminalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should push a command onto history and emit onCommand on submit()', () => {
    const emitted: { command: string }[] = [];
    component.onCommand.subscribe((e) => emitted.push(e));

    component.onCurrentInput('help');
    component.submit();

    expect(emitted).toEqual([{ command: 'help' }]);
    expect(component.history()).toEqual([{ type: 'command', text: 'help' }]);
    expect(component.current()).toBe('');
  });

  it('should not submit an empty command', () => {
    const emitted: unknown[] = [];
    component.onCommand.subscribe((e) => emitted.push(e));
    component.onCurrentInput('');
    component.submit();
    expect(emitted.length).toBe(0);
    expect(component.history().length).toBe(0);
  });

  it('should append a response line via respond()', () => {
    component.respond('a response');
    expect(component.history()).toEqual([{ type: 'response', text: 'a response' }]);
  });

  it('should clear history via clear()', () => {
    component.respond('a response');
    component.clear();
    expect(component.history()).toEqual([]);
  });

  it('should recall previous commands with recallPrevious and stop at the oldest', () => {
    component.onCurrentInput('first');
    component.submit();
    component.onCurrentInput('second');
    component.submit();

    const event = new KeyboardEvent('keydown', { key: 'ArrowUp', cancelable: true });
    component.recallPrevious(event);
    expect(component.current()).toBe('second');

    component.recallPrevious(event);
    expect(component.current()).toBe('first');

    component.recallPrevious(event);
    expect(component.current()).toBe('first');
  });

  it('should recall next commands with recallNext and clear at the end', () => {
    component.onCurrentInput('first');
    component.submit();
    component.onCurrentInput('second');
    component.submit();

    const up = new KeyboardEvent('keydown', { key: 'ArrowUp', cancelable: true });
    component.recallPrevious(up);
    component.recallPrevious(up);
    expect(component.current()).toBe('first');

    const down = new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true });
    component.recallNext(down);
    expect(component.current()).toBe('second');

    component.recallNext(down);
    expect(component.current()).toBe('');
  });

  it('should render the welcomeMessage when provided', () => {
    fixture.componentRef.setInput('welcomeMessage', 'Welcome!');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Welcome!');
  });
});
