package app.hidori;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.provider.CalendarContract;
import android.provider.CalendarContract.Events;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.time.LocalDate;
import java.time.ZoneOffset;

/** 端末のカレンダーの「予定を追加」を、決まった日を入れた状態で開く。保存するかは本人が決める。許可はいらない */
@CapacitorPlugin(name = "Calendar")
public class CalendarPlugin extends Plugin {

    @PluginMethod
    public void add(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_INSERT)
            .setData(Events.CONTENT_URI)
            .putExtra(Events.TITLE, call.getString("title"))
            .putExtra(Events.DESCRIPTION, call.getString("notes"));
        Double start = call.getDouble("start");
        Double end = call.getDouble("end");
        if (start != null && end != null) {
            intent.putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, start.longValue());
            intent.putExtra(CalendarContract.EXTRA_EVENT_END_TIME, end.longValue());
        } else {
            // 終日の予定は、世界標準時の0時で渡す決まり
            long day = LocalDate.parse(call.getString("date", "")).atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli();
            intent.putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, day);
            intent.putExtra(CalendarContract.EXTRA_EVENT_END_TIME, day);
            intent.putExtra(CalendarContract.EXTRA_EVENT_ALL_DAY, true);
        }
        try {
            getActivity().startActivity(intent);
            call.resolve();
        } catch (ActivityNotFoundException error) {
            call.reject("missing");
        }
    }
}
