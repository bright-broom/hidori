package app.hidori;

import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import java.io.IOException;
import java.util.Map;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(CalendarPlugin.class);
        super.onCreate(savedInstanceState);
        bridge.setWebViewClient(
            new BridgeWebViewClient(bridge) {
                @Override
                public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                    return super.shouldInterceptRequest(view, page(request));
                }
            }
        );
    }

    /**
     * 画面ごとの HTML を開く。日程のページ（/e/番号）は、番号によらず1つの HTML を使う。
     * Capacitor の標準は、拡張子のないパスをすべて先頭の index.html で返す。
     */
    private WebResourceRequest page(WebResourceRequest request) {
        Uri url = request.getUrl();
        String last = url.getLastPathSegment();
        if (!"localhost".equals(url.getHost()) || last == null || last.contains(".")) return request;
        String path = url.getPath().replaceFirst("^((?:/[A-Za-z-]+)?/e)/[^/]+/?$", "$1").replaceFirst("/$", "") + "/index.html";
        try {
            getAssets().open("public" + path).close();
        } catch (IOException missing) {
            return request;
        }
        Uri file = url.buildUpon().path(path).build();
        return new WebResourceRequest() {
            public Uri getUrl() {
                return file;
            }

            public boolean isForMainFrame() {
                return request.isForMainFrame();
            }

            public boolean isRedirect() {
                return request.isRedirect();
            }

            public boolean hasGesture() {
                return request.hasGesture();
            }

            public String getMethod() {
                return request.getMethod();
            }

            public Map<String, String> getRequestHeaders() {
                return request.getRequestHeaders();
            }
        };
    }
}
