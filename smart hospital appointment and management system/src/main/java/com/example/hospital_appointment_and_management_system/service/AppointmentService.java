package com.example.hospital_appointment_and_management_system.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.hospital_appointment_and_management_system.api.AppointmentRequest;
import com.example.hospital_appointment_and_management_system.api.AppointmentResponse;
import com.example.hospital_appointment_and_management_system.exception.ConflictException;
import com.example.hospital_appointment_and_management_system.exception.ResourceNotFoundException;
import com.example.hospital_appointment_and_management_system.model.Appointment;
import com.example.hospital_appointment_and_management_system.model.AppointmentStatus;
import com.example.hospital_appointment_and_management_system.model.Doctor;
import com.example.hospital_appointment_and_management_system.model.Patient;
import com.example.hospital_appointment_and_management_system.repository.AppointmentRepository;
import com.example.hospital_appointment_and_management_system.repository.DoctorRepository;
import com.example.hospital_appointment_and_management_system.repository.PatientRepository;

@Service
public class AppointmentService {
    private final AppointmentRepository appointmentRepository;
    private final DoctorRepository doctorRepository;
    private final PatientRepository patientRepository;

    @Autowired
    public AppointmentService(AppointmentRepository appointmentRepository,
            DoctorRepository doctorRepository, PatientRepository patientRepository) {
        this.appointmentRepository = appointmentRepository;
        this.doctorRepository = doctorRepository;
        this.patientRepository = patientRepository;
    }

    @Transactional
    public AppointmentResponse book(AppointmentRequest request) {
        Doctor doctor = doctorRepository.findByIdForUpdate(request.doctorId())
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found"));
        if (!doctor.isAvailable()) {
            throw new ConflictException("This doctor is not currently available");
        }
        Patient patient = patientRepository.findById(request.patientId())
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found"));
        LocalDateTime appointmentDateTime = request.appointmentDateTime();
        if (!appointmentDateTime.isAfter(LocalDateTime.now())) {
            throw new IllegalArgumentException("Appointment must be in the future");
        }
        if (appointmentRepository.hasActiveSlot(doctor.getId(), appointmentDateTime, AppointmentStatus.CANCELLED)) {
            throw new ConflictException("This doctor already has an appointment at that date and time");
        }
        LocalDate date = appointmentDateTime.toLocalDate();
        int tokenNumber = Math.toIntExact(appointmentRepository.countTokensForDay(
                doctor.getId(), date.atStartOfDay(), date.plusDays(1).atStartOfDay().minusNanos(1)) + 1);
        Appointment appointment = appointmentRepository.save(new Appointment(
                patient, doctor, appointmentDateTime, tokenNumber, request.emergency()));
        return toResponse(appointment);
    }

    @Transactional(readOnly = true)
    public AppointmentResponse findById(Long id) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found"));
        return toResponse(appointment);
    }

    @Transactional
    public AppointmentResponse updateStatus(Long id, AppointmentStatus status) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found"));
        if (appointment.getStatus() == AppointmentStatus.COMPLETED
                || appointment.getStatus() == AppointmentStatus.CANCELLED) {
            throw new ConflictException("A completed or cancelled appointment cannot be changed");
        }
        appointment.setStatus(status);
        return toResponse(appointment);
    }

    @Transactional(readOnly = true)
    public List<AppointmentResponse> findQueue(LocalDate date, Long doctorId) {
        LocalDate queueDate = date == null ? LocalDate.now() : date;
        List<Appointment> appointments = appointmentRepository.findQueue(
                doctorId, queueDate.atStartOfDay(), queueDate.plusDays(1).atStartOfDay().minusNanos(1),
                AppointmentStatus.CANCELLED);
        return appointments.stream()
                .sorted(Comparator.comparing(Appointment::isEmergency).reversed()
                        .thenComparing(Appointment::getAppointmentDateTime)
                        .thenComparingInt(Appointment::getTokenNumber))
                .map(this::toResponse)
                .toList();
    }

    private AppointmentResponse toResponse(Appointment appointment) {
        return new AppointmentResponse(
                appointment.getId(),
                appointment.getPatient().getName(),
                appointment.getDoctor().getId(),
                appointment.getDoctor().getName(),
                appointment.getDoctor().getSpecialization().getName(),
                appointment.getAppointmentDateTime(),
                appointment.getTokenNumber(),
                appointment.isEmergency(),
                appointment.getStatus());
    }
}
