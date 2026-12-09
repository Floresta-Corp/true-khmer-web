import { useState, useEffect, useMemo } from "react";
import { Calendar as CalendarIcon } from "lucide-react";
import {
  endOfDay,
  format,
  isValid,
  parse,
  parseISO,
  startOfToday,
} from "date-fns";
import { Calendar } from "~/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "~/components/ui/input-group";

const DATE_FORMAT = "PPP";

type VolunteerDatePickerFieldProps = {
  value?: string;
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
  disablePastDates?: boolean;
};

/**
 * A deadline lasts until the end of the chosen day. Midnight at its start
 * would make "today" already past, which the API refuses ("must be in the
 * future").
 */
function toDeadline(day: Date) {
  return endOfDay(day).toISOString();
}

export default function VolunteerDatePickerField({
  value,
  onChange,
  error,
  placeholder = "Select application deadline",
  disablePastDates = true,
}: VolunteerDatePickerFieldProps) {
  const parsedDate = value ? parseISO(value) : undefined;
  const selectedDate =
    parsedDate && isValid(parsedDate) ? parsedDate : undefined;
  // Memoised so the `disabled` matcher keeps a stable identity across renders.
  const minDate = useMemo(
    () => (disablePastDates ? startOfToday() : undefined),
    [disablePastDates],
  );
  const disabledDays = useMemo(
    () => (minDate ? { before: minDate } : undefined),
    [minDate],
  );

  const [inputValue, setInputValue] = useState(
    selectedDate ? format(selectedDate, DATE_FORMAT) : "",
  );

  useEffect(() => {
    setInputValue(selectedDate ? format(selectedDate, DATE_FORMAT) : "");
  }, [value]);

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    setInputValue(raw);

    if (raw === "") {
      onChange("");
      return;
    }

    const parsed = parse(raw, DATE_FORMAT, new Date());
    if (!isValid(parsed)) {
      return;
    }

    // A fully typed-out past date must not silently keep the previously
    // committed value; clear it so the field's own validation surfaces.
    onChange(minDate && parsed < minDate ? "" : toDeadline(parsed));
  }

  function handleCalendarSelect(date: Date | undefined) {
    if (date) {
      setInputValue(format(date, DATE_FORMAT));
      onChange(toDeadline(date));
    } else {
      setInputValue("");
      onChange("");
    }
  }

  return (
    <>
      <div>
        <Popover>
          <PopoverTrigger asChild>
            <InputGroup
              className={`relative mt-1.5 flex cursor-pointer items-center gap-2 rounded-lg bg-[#F8FAFC] px-1 py-5 ${
                error
                  ? "border-red-500 has-[[data-slot=input-group-control]:focus-visible]:border-red-500 has-[[data-slot=input-group-control]:focus-visible]:ring-red-500/45"
                  : "border-transparent has-[[data-slot=input-group-control]:focus-visible]:border-blue-500/45 has-[[data-slot=input-group-control]:focus-visible]:ring-blue-500/45"
              }`}
            >
              <InputGroupAddon>
                <CalendarIcon className="size-4 text-[#99a1af]" />
              </InputGroupAddon>
              <InputGroupInput
                value={inputValue}
                onChange={handleInputChange}
                placeholder={placeholder}
                className="h-11 w-full rounded-lg border-transparent bg-transparent p-0 text-sm font-medium shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
              />
            </InputGroup>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto p-0">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={handleCalendarSelect}
              disabled={disabledDays}
              startMonth={minDate}
              defaultMonth={selectedDate ?? minDate}
            />
          </PopoverContent>
        </Popover>
      </div>
      {error ? <p className="text-xs text-red-500">{error}</p> : null}
    </>
  );
}
