import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

/// GeoGame API client. Same JSON endpoints the website uses.
const String apiBase = 'https://mern.tomasstep.com';

final GlobalKey<NavigatorState> navigatorKey = GlobalKey<NavigatorState>();

/// Called when the server says the JWT expired (set in main.dart).
void Function()? onUnauthorized;

/// The logged-in user and their JWT (kept in memory, like the website's session).
class Session {
  static int id = -1;
  static String firstName = '';
  static String lastName = '';
  static String login = '';
  static String token = '';

  static bool get loggedIn => token.isNotEmpty;

  static void start(Map data) {
    id = (data['id'] as num).toInt();
    firstName = (data['firstName'] ?? '').toString();
    lastName = (data['lastName'] ?? '').toString();
    login = (data['login'] ?? '').toString();
    token = (data['accessToken'] ?? '').toString();
  }

  static void clear() {
    id = -1;
    firstName = lastName = login = token = '';
  }
}

class ApiResult {
  final int status;
  final Map<String, dynamic> data;
  final bool networkError;
  ApiResult(this.status, this.data, {this.networkError = false});

  String get error => (data['error'] ?? '').toString();
  bool get ok => !networkError && status >= 200 && status < 300 && error.isEmpty;
}

/// POST JSON to [path]. With [auth] the JWT is sent and kept fresh.
Future<ApiResult> postJSON(String path, Map<String, dynamic> body, {bool auth = false}) async {
  try {
    final res = await http
        .post(
          Uri.parse('$apiBase$path'),
          headers: {
            'Content-Type': 'application/json',
            if (auth) 'Authorization': 'Bearer ${Session.token}',
          },
          body: jsonEncode({...body, if (auth) 'jwtToken': Session.token}),
        )
        .timeout(const Duration(seconds: 20));

    Map<String, dynamic> data;
    try {
      data = jsonDecode(res.body) as Map<String, dynamic>;
    } catch (_) {
      data = {'error': 'Unexpected server response'};
    }

    if (auth) {
      if (res.statusCode == 401) {
        Session.clear();
        onUnauthorized?.call();
      } else if ((data['jwtToken'] ?? '').toString().isNotEmpty) {
        Session.token = data['jwtToken'].toString();
      }
    }
    return ApiResult(res.statusCode, data);
  } catch (_) {
    return ApiResult(0, {'error': 'Could not reach the server.'}, networkError: true);
  }
}
