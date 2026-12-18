package com.example.hospital_appointment_and_management_system.api;

public record DoctorResponse(Long id, String name, String email, String specialization, boolean available) {
}
