import 'package:equatable/equatable.dart';

class AppUser extends Equatable {
  const AppUser({required this.id, required this.email, required this.displayName, required this.role});

  final String id;
  final String? email;
  final String? displayName;
  final String role;

  factory AppUser.fromJson(Map<String, dynamic> json) => AppUser(
        id: json['id'] as String,
        email: json['email'] as String?,
        displayName: json['displayName'] as String?,
        role: json['role'] as String? ?? 'user',
      );

  @override
  List<Object?> get props => [id, email, displayName, role];
}
