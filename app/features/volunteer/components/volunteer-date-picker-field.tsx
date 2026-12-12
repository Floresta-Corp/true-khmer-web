import { Calendar as CalendarIcon } from "lucide-react";
import { endOfDay, format, isValid, parseISO } from "date-fns";
import { Calendar } from "~/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import { InputGroup, InputGroupAddon } from "~/components/ui/input-group";
import type { Matcher } from "react-day-picker";
import { enUS } from "date-fns/locale";
type VolunteerDatePickerFieldProps = {
  value?: string;
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
  disablePastDates?: boolean;
  disableAfter?: Date;
  disableBefore?: Date;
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
  disableAfter,
  placeholder = "Select date",
  disableBefore,
}: VolunteerDatePickerFieldProps) {
  const parsedDate = value ? parseISO(value) : undefined;
  const selectedDate =
    parsedDate && isValid(parsedDate) ? parsedDate : undefined;

  function handleCalendarSelect(date: Date | undefined) {
    if (date) {
      onChange(toDeadline(date));
    } else {
      onChange("");
    }
  }
  return (
    <>
      <div>
        <Popover>
          <PopoverTrigger asChild>
            <InputGroup
              className={`relative ${selectedDate ? "text-[#364153]" : "text-muted-foreground"} mt-1.5 flex cursor-pointer items-center gap-2 rounded-lg bg-[#F8FAFC] px-1 py-5 text-sm font-medium hover:text-black ${
                error
                  ? "border-red-500 has-[[data-slot=input-group-control]:focus-visible]:border-red-500 has-[[data-slot=input-group-control]:focus-visible]:ring-red-500/45"
                  : "border-transparent has-[[data-slot=input-group-control]:focus-visible]:border-blue-500/45 has-[[data-slot=input-group-control]:focus-visible]:ring-blue-500/45"
              }`}
            >
              <InputGroupAddon>
                <CalendarIcon className="size-4 text-[#99a1af]" />
              </InputGroupAddon>

              <button>
                {selectedDate
                  ? format(selectedDate, "MMM dd, yyyy", { locale: enUS })
                  : placeholder}
              </button>
            </InputGroup>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto p-0">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={handleCalendarSelect}
              disabled={
                [
                  isValid(disableAfter) && {
                    after: disableAfter,
                  },
                  isValid(disableBefore) && {
                    before: disableBefore,
                  },
                ].filter(Boolean) as Matcher[]
              }
              defaultMonth={selectedDate}
            />
          </PopoverContent>
        </Popover>
      </div>
      {error ? <p className="text-xs text-red-500">{error}</p> : null}
    </>
  );
}
