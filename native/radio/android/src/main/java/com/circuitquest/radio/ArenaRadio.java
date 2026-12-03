package com.circuitquest.radio;

import android.bluetooth.*;
import android.content.Context;
import android.content.Intent;
import android.provider.Settings;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "ArenaRadio", permissions = {
    @Permission(alias = "nearby", strings = {"android.permission.BLUETOOTH_CONNECT"})
})
public class ArenaRadio extends Plugin {
    private static final UUID SERVICE = UUID.fromString("bfe4208e-c3d0-4bea-a917-031a042d8ef1");
    private final ExecutorService writer = Executors.newSingleThreadExecutor();
    private BluetoothServerSocket server;
    private BluetoothSocket socket;
    private int generation;

    private BluetoothAdapter adapter() {
        BluetoothManager manager = (BluetoothManager)getContext().getSystemService(Context.BLUETOOTH_SERVICE);
        return manager == null ? null : manager.getAdapter();
    }
    @PluginMethod public void settings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_BLUETOOTH_SETTINGS);
            getContext().startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            call.resolve();
        }
        catch (Exception e) { call.reject("Open Bluetooth in Android settings."); }
    }
    @PluginMethod public void devices(PluginCall call) {
        if (android.os.Build.VERSION.SDK_INT >= 31 && getPermissionState("nearby") != PermissionState.GRANTED) {
            requestPermissionForAlias("nearby", call, "listDevices");
        } else listDevices(call);
    }
    @PermissionCallback private void listDevices(PluginCall call) {
        try {
            BluetoothAdapter bt = adapter();
            if (bt == null || !bt.isEnabled()) { call.reject("Enable Bluetooth on this phone."); return; }
            JSArray devices = new JSArray();
            for (BluetoothDevice d : bt.getBondedDevices()) {
                JSObject entry = new JSObject();
                entry.put("name", d.getName()); entry.put("address", d.getAddress()); devices.put(entry);
            }
            JSObject result = new JSObject(); result.put("devices", devices); call.resolve(result);
        } catch (SecurityException e) { call.reject("Allow Nearby devices in Android app settings."); }
    }
    private static void closeQuietly(Closeable resource) {
        if (resource != null) try { resource.close(); } catch (IOException ignored) {}
    }
    private synchronized void reset() {
        generation++;
        closeQuietly(server); closeQuietly(socket);
        server = null; socket = null;
    }
    @PluginMethod public synchronized void stop(PluginCall call) { reset(); call.resolve(); }
    @Override protected void handleOnDestroy() { reset(); writer.shutdownNow(); }
    @PluginMethod public synchronized void start(PluginCall call) {
        reset();
        int token = generation;
        String address = call.getString("address");
        String session = call.getString("session");
        new Thread(() -> runLink(token, address, session), "arena-radio").start();
        call.resolve();
    }
    private synchronized void event(int token, String session, String kind, String value) {
        if (token != generation) return;
        JSObject data = new JSObject();
        data.put("session", session); data.put("kind", kind); data.put("value", value);
        notifyListeners("radio", data);
    }
    private void runLink(int token, String address, String session) {
        try {
            BluetoothSocket link;
            BluetoothServerSocket listener;
            synchronized (this) {
                if (token != generation) return;
                BluetoothAdapter bt = adapter();
                if (bt == null || !bt.isEnabled()) throw new IOException("Enable Bluetooth.");
                if (address == null) server = bt.listenUsingRfcommWithServiceRecord("CircuitQuest", SERVICE);
                else socket = bt.getRemoteDevice(address).createRfcommSocketToServiceRecord(SERVICE);
                listener = server; link = socket;
            }
            if (listener != null) {
                link = listener.accept();
                synchronized (this) {
                    if (token != generation) { closeQuietly(link); return; }
                    socket = link; closeQuietly(server); server = null;
                }
            } else link.connect();
            event(token, session, "connected", "");
            InputStream in = new BufferedInputStream(link.getInputStream());
            ByteArrayOutputStream line = new ByteArrayOutputStream();
            int b;
            while ((b = in.read()) != -1) {
                if (b == 10) {
                    event(token, session, "message", line.toString("UTF-8")); line.reset();
                } else {
                    if (line.size() >= 8192) throw new IOException("Oversized message");
                    line.write(b);
                }
            }
        } catch (Exception ignored) {
            // Closing the socket also interrupts a pending accept or read.
        } finally {
            synchronized (this) {
                if (token == generation) { event(token, session, "closed", "Bluetooth link closed. Check pairing and host again."); reset(); }
            }
        }
    }
    @PluginMethod public synchronized void send(PluginCall call) {
        BluetoothSocket link = socket;
        String payload = call.getString("value");
        if (link == null || payload == null || payload.length() > 8191 || payload.contains("\n")) {
            call.reject("Invalid Bluetooth message or closed link."); return;
        }
        writer.execute(() -> {
            try {
                link.getOutputStream().write((payload + "\n").getBytes(StandardCharsets.UTF_8));
                call.resolve();
            } catch (IOException e) { call.reject("Bluetooth write failed."); }
        });
    }
}
