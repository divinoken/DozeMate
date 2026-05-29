import { useState, useEffect } from 'react';
import { medicineService } from '../services/medicineService';

export const useMedicines = () => {
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMedicines = async () => {
      const { data, error } = await medicineService.getAll();
      if (!error) setMedicines(data);
      setLoading(false);
    };
    fetchMedicines();
  }, []);

  return { medicines, loading };
};
