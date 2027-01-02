import type { ComponentChildren, JSX } from "preact";
import { useId, useLayoutEffect, useRef, useState } from "preact/hooks";

import { type Choice, type ChoiceGroup, choiceWith, Key, nextChoice, placeFor } from "./choices.ts";

/** Cards side by side. */
const MOST_ACROSS = 4;

export type PickerProps<Value> = {
  /** What is chosen here. */
  label: string;
  value: Value;
  groups: readonly ChoiceGroup<Value>[];
  /** Cards have large pictures and stand side by side. */
  hasCards?: boolean;
  isDisabled?: boolean;
  /** Stands beside all that there is to choose from, about the one that is pointed at. */
  details?: ComponentChildren;
  /** Opens on the page and not over all of it, where a pointer that is part of the page would lie under it. */
  isInPlace?: boolean;
  onChange: (value: Value) => void;
  /** Somebody looks at one of them, first at the one that is chosen. Null once they no longer do. */
  onPoint?: (value: Value | null) => void;
};

/** A button that shows what is chosen, and opens everything that could be. */
export function Picker<Value>(props: PickerProps<Value>): JSX.Element {
  const { label, value, groups, hasCards = false, isDisabled = false, isInPlace = false } = props;
  const [isOpen, setIsOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  const choices = groups.flatMap((group) => group.choices);
  const chosen = choices.findIndex((choice) => choice.value === value);
  const [pointed, setPointed] = useState(chosen);
  const now = choices[chosen];

  const point = (index: number): void => {
    setPointed(index);
    const choice = choices[index];
    if (choice !== undefined) {
      props.onPoint?.(choice.value);
    }
  };
  const open = (): void => {
    point(chosen);
    setIsOpen(true);
  };
  const close = (): void => {
    if (isOpen) {
      setIsOpen(false);
      props.onPoint?.(null);
    }
  };
  const choose = (index: number): void => {
    const choice = choices[index];
    close();
    if (choice !== undefined && index !== chosen) {
      props.onChange(choice.value);
    }
  };
  const press = (event: KeyboardEvent): void => {
    if (event.key === Key.close) {
      close();
    } else if (event.key === Key.enter || event.key === Key.space) {
      choose(pointed);
    } else {
      const boxes = choices.map((_, index) => boxOf(document.getElementById(`${id}-${index}`)));
      const names = choices.map(({ name }) => name);
      const next =
        nextChoice(event.key, pointed, boxes) ??
        (event.key.length === 1 ? choiceWith(event.key, pointed, names) : null);
      if (next === null) {
        return;
      }
      point(next);
    }
    // Whatever lies behind must not hear it: Escape would also end the pause.
    event.preventDefault();
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        class={["picker", now?.tone ?? ""].join(" ").trim()}
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={id}
        aria-activedescendant={isOpen ? `${id}-${pointed}` : undefined}
        disabled={isDisabled}
        onClick={isOpen ? close : open}
        onBlur={close}
        onKeyDown={(event) => {
          if (isOpen) {
            press(event);
          } else if (event.key === Key.down || event.key === Key.up) {
            event.preventDefault();
            open();
          }
        }}
      >
        <Pictures of={now} />
        <span>{now?.name}</span>
      </button>
      {isOpen && !isDisabled && (
        <Panel
          id={id}
          label={label}
          opener={button.current}
          groups={groups}
          hasCards={hasCards}
          details={props.details}
          isInPlace={isInPlace}
          chosen={chosen}
          pointed={pointed}
          onPoint={point}
          onChoose={choose}
        />
      )}
    </>
  );
}

type PanelProps<Value> = {
  id: string;
  label: string;
  opener: HTMLElement | null;
  groups: readonly ChoiceGroup<Value>[];
  hasCards: boolean;
  details: ComponentChildren;
  isInPlace: boolean;
  chosen: number;
  pointed: number;
  onPoint: (index: number) => void;
  onChoose: (index: number) => void;
};

/** Lies over everything else, a dialog too, near what has opened it. */
function Panel<Value>(props: PanelProps<Value>): JSX.Element {
  const { id, label, opener, groups, hasCards, details, isInPlace, chosen, pointed } = props;
  const panel = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = panel.current;
    if (element === null) {
      return;
    }
    if (!isInPlace) {
      element.showPopover();
    }
    const place = (): void => {
      element.style.maxHeight = "";
      element.style.minWidth = `${opener?.offsetWidth ?? 0}px`;
      const { left, top, height } = placeFor(boxOf(opener), boxOf(element), { width: innerWidth, height: innerHeight });
      Object.assign(element.style, { left: `${left}px`, top: `${top}px`, maxHeight: `${height}px` });
    };
    /** Its button may move under it, whose place it keeps to. */
    const follow = ({ target }: Event): void => {
      if (!(target instanceof Node && element.contains(target))) {
        place();
      }
    };
    place();
    window.addEventListener("resize", follow);
    window.addEventListener("scroll", follow, { capture: true });
    return () => {
      window.removeEventListener("resize", follow);
      window.removeEventListener("scroll", follow, { capture: true });
    };
  }, [opener, isInPlace]);

  useLayoutEffect(() => {
    document.getElementById(`${id}-${pointed}`)?.scrollIntoView({ block: "nearest" });
  }, [id, pointed]);

  const firsts = groups.map((_, index) => groups.slice(0, index).reduce((sum, { choices }) => sum + choices.length, 0));
  return (
    <div
      ref={panel}
      id={id}
      popover={isInPlace ? undefined : "manual"}
      class={panelClass(hasCards, details !== undefined)}
      role="listbox"
      aria-label={label}
      // The button keeps the focus, and with it the keys.
      onMouseDown={(event) => {
        event.preventDefault();
      }}
    >
      <div class="groups">
        {groups.map(({ name, choices }, group) => (
          <fieldset
            key={name ?? group}
            aria-label={name ?? label}
            style={{ "--across": Math.min(MOST_ACROSS, choices.length) }}
          >
            {name !== null && <h3>{name}</h3>}
            {choices.map((choice, place) => {
              const index = (firsts[group] ?? 0) + place;
              return (
                <Option
                  key={choice.name}
                  id={`${id}-${index}`}
                  choice={choice}
                  isChosen={index === chosen}
                  isPointed={index === pointed}
                  onPoint={() => {
                    props.onPoint(index);
                  }}
                  onChoose={() => {
                    props.onChoose(index);
                  }}
                />
              );
            })}
          </fieldset>
        ))}
      </div>
      {details !== undefined && <div class="details">{details}</div>}
    </div>
  );
}

function panelClass(hasCards: boolean, hasDetails: boolean): string {
  return ["picker-panel", hasCards ? "cards" : "", hasDetails ? "rack" : ""].filter(Boolean).join(" ");
}

type OptionProps<Value> = {
  id: string;
  choice: Choice<Value>;
  isChosen: boolean;
  isPointed: boolean;
  onPoint: () => void;
  onChoose: () => void;
};

function Option<Value>({ id, choice, isChosen, isPointed, onPoint, onChoose }: OptionProps<Value>): JSX.Element {
  const { name, note, tone = "" } = choice;
  return (
    <button
      type="button"
      id={id}
      // The arrow keys lead here, not Tab.
      tabIndex={-1}
      role="option"
      class={["option", tone, isPointed ? "pointed" : ""].join(" ").trim()}
      aria-selected={isChosen}
      onMouseMove={isPointed ? undefined : onPoint}
      onClick={onChoose}
    >
      <Pictures of={choice} />
      <span>{name}</span>
      {note !== undefined && <small>{note}</small>}
    </button>
  );
}

function Pictures<Value>({ of }: { of: Choice<Value> | undefined }): JSX.Element | null {
  const pictures = of?.pictures ?? [];
  return pictures.length === 0 ? null : (
    <span class={pictures.length === 1 ? "pictures" : "pictures many"}>
      {pictures.map((address) => (
        <img key={address} src={address} alt="" />
      ))}
    </span>
  );
}

function boxOf(element: HTMLElement | null): DOMRect {
  return element?.getBoundingClientRect() ?? new DOMRect();
}
