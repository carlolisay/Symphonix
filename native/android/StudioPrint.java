package APP_PACKAGE;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.content.Context;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "StudioPrint")
public class StudioPrint extends Plugin {
    @PluginMethod
    public void print(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try {
                PrintManager manager = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
                manager.print("Symphonix", getBridge().getWebView().createPrintDocumentAdapter("Symphonix"),
                    new PrintAttributes.Builder().build());
                call.resolve();
            } catch (RuntimeException e) { call.reject("Unable to print", e); }
        });
    }
}
