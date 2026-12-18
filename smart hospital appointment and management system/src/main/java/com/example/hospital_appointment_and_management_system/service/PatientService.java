package com.example.hospital_appointment_and_management_system.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.hospital_appointment_and_management_system.api.PatientRequest;
import com.example.hospital_appointment_and_management_system.api.PatientResponse;
import com.example.hospital_appointment_and_management_system.exception.ConflictException;
import com.example.hospital_appointment_and_management_system.model.Patient;
import com.example.hospital_appointment_and_management_system.repository.PatientRepository;

@Service
public class PatientService {
    private final PatientRepository patientRepository;

    @Autowired
    public PatientService(PatientRepository patientRepository) {
        this.patientRepository = patientRepository;
    }

    @Transactional
    public PatientResponse register(PatientRequest request) {
        String email = request.email().trim().toLowerCase();
        if (patientRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("A patient with this email already exists");
        }
        Patient patient = patientRepository.save(new Patient(
                request.name().trim(), email, request.phone().trim()));
        return toResponse(patient);
    }

    @Transactional(readOnly = true)
    public List<PatientResponse> findAll() {
        return patientRepository.findAll().stream().map(this::toResponse).toList();
    }

    private PatientResponse toResponse(Patient patient) {
        return new PatientResponse(patient.getId(), patient.getName(), patient.getEmail(), patient.getPhone());
    }
}
