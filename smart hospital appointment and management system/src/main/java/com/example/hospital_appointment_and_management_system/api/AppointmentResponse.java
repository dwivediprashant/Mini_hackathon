package com.example.hospital_appointment_and_management_system.api;

import java.time.LocalDateTime;

import com.example.hospital_appointment_and_management_system.model.AppointmentStatus;

public record AppointmentResponse(
        Long id,
        String patientName,
        Long doctorId,
        String doctorName,
        String specialization,
        LocalDateTime appointmentDateTime,
        int tokenNumber,
        boolean emergency,
        AppointmentStatus status) {
}
